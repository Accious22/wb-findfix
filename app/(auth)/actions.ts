"use server";

import { redirect } from "next/navigation";
import {
  hasErrors,
  normalizePhone,
  readLoginForm,
  readRegisterForm,
  validateLogin,
  validateRegister,
  type FieldErrors,
  type LoginField,
  type RegisterField,
} from "@/lib/auth-validation";
import { destinationAfterLogin } from "@/lib/roles";
import { createClient } from "@/lib/supabase-server";
import type { Role } from "@/types";

export type FormStatus = "idle" | "invalid" | "wrong-credentials" | "deactivated" | "locked" | "exists" | "unconfirmed" | "unavailable" | "registered";

export type LoginState = {
  status: FormStatus;
  errors: FieldErrors<LoginField>;
  /** Echoed back so the form keeps what was typed. Never includes the password. */
  values: { email: string };
};

export type RegisterState = {
  status: FormStatus;
  errors: FieldErrors<RegisterField>;
  values: { accountType: "customer" | "technician"; firstName: string; lastName: string; email: string; phone: string };
};

type AuthErrorLike = { status?: number; code?: string; message?: string };

function isRateLimited(error: AuthErrorLike): boolean {
  return error.status === 429 || (error.code ?? "").includes("rate_limit");
}

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const input = readLoginForm(formData);
  const values = { email: input.email };

  // Checked again here: the browser checks are only for quick feedback (SEC-05).
  const errors = validateLogin(input);
  if (hasErrors(errors)) return { status: "invalid", errors, values };

  let error: AuthErrorLike | null;
  let destination = "/login";
  try {
    const supabase = await createClient();
    const result = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
    error = result.error;
    if (!error && result.data.user) {
      const userId = result.data.user.id;
      // RLS lets a user read their own profile and role.
      const [{ data: profile }, { data: roleRow }] = await Promise.all([
        supabase.from("profiles").select("is_active").eq("id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
      ]);
      if (!profile?.is_active || !roleRow) {
        // REQ-ADM-01: a deactivated account cannot log in. proxy.ts does not run on the redirect
        // below, so the session has to be dropped here.
        await supabase.auth.signOut({ scope: "local" });
        return { status: profile && !profile.is_active ? "deactivated" : "unavailable", errors: {}, values };
      }
      // REQ-AUTH-02: back to the page they asked for, or their role's dashboard.
      destination = destinationAfterLogin(roleRow.role as Role, String(formData.get("next") ?? ""));
    }
  } catch {
    return { status: "unavailable", errors: {}, values };
  }

  if (error) {
    // Too many attempts. Per-email-and-IP backoff (SEC-03, login_attempts) is added in Sprint 2.
    if (isRateLimited(error)) return { status: "locked", errors: {}, values };
    // Checked before the generic 400, which Supabase also uses for an unconfirmed email.
    if (error.code === "email_not_confirmed") return { status: "unconfirmed", errors: {}, values };
    if (error.code === "invalid_credentials" || error.status === 400) {
      return { status: "wrong-credentials", errors: {}, values };
    }
    return { status: "unavailable", errors: {}, values };
  }

  redirect(destination);
}

export async function register(_previous: RegisterState, formData: FormData): Promise<RegisterState> {
  const input = readRegisterForm(formData);
  const values = {
    accountType: input.accountType,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
  };

  const errors = validateRegister(input);
  if (hasErrors(errors)) return { status: "invalid", errors, values };

  let error: AuthErrorLike | null;
  try {
    const supabase = await createClient();
    ({ error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        // Every new account starts as a Customer (FF-15). requested_role only flags a
        // technician application for the Admin to review; it never sets the role.
        data: {
          full_name: `${input.firstName} ${input.lastName}`,
          phone: normalizePhone(input.phone),
          requested_role: input.accountType,
        },
      },
    }));
  } catch {
    return { status: "unavailable", errors: {}, values };
  }

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { status: "exists", errors: {}, values };
    }
    if (error.code === "weak_password") {
      return { status: "invalid", errors: { password: "Choose a stronger password." }, values };
    }
    if (isRateLimited(error)) return { status: "locked", errors: {}, values };
    return { status: "unavailable", errors: {}, values };
  }

  return { status: "registered", errors: {}, values };
}
