"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { CREATABLE_ROLES, isRole, isUuid, validateNewAccount, type NewAccountErrors } from "@/lib/admin-users";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { createClient } from "@/lib/supabase-server";
import type { Role } from "@/types";

/**
 * Admin user management (FF-85; REQ-ADM-01, REQ-ADM-02, REQ-ADM-05, SEC-05).
 * Every action checks that the caller is an active Admin. Role and status changes run through
 * the database functions assign_role() and set_account_active() with the Admin's own session,
 * so the database checks them again and the audit log (FF-27) names the Admin as the actor.
 * The secret-key client is used only for Supabase Auth: creating the login and blocking
 * sign-in of a deactivated account.
 */

export type ActionResult = { status: "idle" | "done" | "error"; message?: string };
export type CreateAccountState = {
  status: "idle" | "created" | "invalid" | "error";
  message?: string;
  errors?: NewAccountErrors;
  values?: { fullName: string; email: string; role: string };
  /** Shown once to the Admin, to pass on privately. Never stored or logged. */
  temporaryPassword?: string;
};

const BAN_FOREVER = "876000h"; // about 100 years
const DB_MESSAGES: Record<string, string> = {
  "42501": "Only an Admin can do that, and never on their own account.",
  P0002: "That account no longer exists.",
};

async function requireAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

const NOT_ADMIN: ActionResult = { status: "error", message: "Only an active Admin can manage accounts." };

export async function createAccount(_prev: CreateAccountState, formData: FormData): Promise<CreateAccountState> {
  const values = {
    fullName: String(formData.get("fullName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    role: String(formData.get("role") ?? ""),
  };
  if (!(await requireAdmin())) return { status: "error", message: NOT_ADMIN.message, values };

  const errors = validateNewAccount(values.fullName, values.email, values.role);
  if (Object.keys(errors).length) return { status: "invalid", errors, values };

  const admin = createAdminClient();
  const temporaryPassword = randomBytes(18).toString("base64url");
  const created = await admin.auth.admin.createUser({
    email: values.email,
    password: temporaryPassword,
    email_confirm: true,
    user_metadata: { full_name: values.fullName },
  });
  if (created.error || !created.data.user) {
    const exists = created.error?.code === "email_exists" || created.error?.code === "user_already_exists";
    return {
      status: "error",
      message: exists ? "An account with this email already exists." : "The account could not be created. Please try again.",
      values,
    };
  }

  // The sign-up trigger (0001) made it a Customer; the Admin's own session assigns the staff
  // role so the audit log records who did it.
  const supabase = await createClient();
  const assigned = await supabase.rpc("assign_role", { target_user: created.data.user.id, new_role: values.role as Role });
  if (assigned.error) {
    // Do not leave a half-made account behind.
    const removed = await admin.auth.admin.deleteUser(created.data.user.id);
    if (removed.error) {
      console.error("admin users: cleanup of half-made account failed", created.data.user.id, removed.error.code ?? removed.error.message);
      return {
        status: "error",
        message: `The role could not be assigned, and the new login for ${values.email} could not be removed. Find it in the list and deactivate it, or ask the developer to delete it.`,
        values,
      };
    }
    return { status: "error", message: "The role could not be assigned, so the account was not created.", values };
  }

  revalidatePath("/admin/users");
  return {
    status: "created",
    message: `Account created for ${values.email}.`,
    temporaryPassword,
    values: { fullName: "", email: "", role: CREATABLE_ROLES[0] },
  };
}

export async function changeRole(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return NOT_ADMIN;
  const userId = formData.get("userId");
  const role = formData.get("role");
  if (!isUuid(userId) || !isRole(role)) return { status: "error", message: "Choose a valid role." };
  if (userId === me.id) return { status: "error", message: "You cannot change your own role." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("assign_role", { target_user: userId, new_role: role });
  if (error) return { status: "error", message: DB_MESSAGES[error.code] ?? "The role could not be changed." };
  revalidatePath("/admin/users");
  return { status: "done", message: "Role updated." };
}

export async function setAccountActive(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!me) return NOT_ADMIN;
  const userId = formData.get("userId");
  const activeRaw = formData.get("active");
  if (!isUuid(userId) || (activeRaw !== "true" && activeRaw !== "false")) {
    return { status: "error", message: "That request was not valid." };
  }
  if (userId === me.id) return { status: "error", message: "You cannot deactivate your own account." };
  const active = activeRaw === "true";

  // 1. Block or allow sign-in in Supabase Auth first (REQ-ADM-01: a deactivated user cannot log
  //    in). If this fails, nothing has changed and the Admin can simply try again.
  const auth = createAdminClient().auth.admin;
  const ban = (on: boolean) => auth.updateUserById(userId, { ban_duration: on ? BAN_FOREVER : "none" });
  const first = await ban(!active);
  if (first.error) {
    console.error("admin users: sign-in block update failed", first.error.code ?? first.error.message);
    return { status: "error", message: "The account could not be updated. Please try again." };
  }

  // 2. The database change (checked by is_admin() and audited as account_status_change). If it
  //    is refused, put the sign-in block back so Auth and the database agree.
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_account_active", { target_user: userId, active });
  if (error) {
    const undo = await ban(active);
    if (undo.error) console.error("admin users: sign-in block undo failed", userId, undo.error.code ?? undo.error.message);
    return { status: "error", message: DB_MESSAGES[error.code] ?? "The account could not be updated." };
  }
  revalidatePath("/admin/users");
  return { status: "done", message: active ? "Account reactivated." : "Account deactivated." };
}
