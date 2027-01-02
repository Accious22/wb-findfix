"use server";

import { headers } from "next/headers";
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
import { DASHBOARD_BY_ROLE } from "@/lib/auth";
import { checkLock, clearFailures, recordAttempt, removeAttempt } from "@/lib/login-lockout";
import { clientIp } from "@/lib/request-ip";
import { createAdminClient } from "@/lib/supabase-admin";
import { createClient } from "@/lib/supabase-server";
import type { Role } from "@/types";

export type FormStatus =
  | "idle" | "invalid" | "wrong-credentials" | "locked" | "exists" | "unconfirmed" | "unavailable" | "registered"
  | "deactivated";

export type LoginState = {
  status: FormStatus;
  errors: FieldErrors<LoginField>;
  /** Echoed back so the form keeps what was typed. Never includes the password. */
  values: { email: string };
  /** With status "locked" from the SEC-03 backoff: whole minutes until the next try. */
  retryAfterMinutes?: number;
};

export type RegisterState = {
  status: FormStatus;
  errors: FieldErrors<RegisterField>;
  values: { accountType: "customer" | "technician"; firstName: string; lastName: string; email: string; phone: string };
};

type AuthErrorLike = { status?: number; code?: string; message?: string };

/** A lockout write that fails must be visible in the logs, or the backoff stops silently. */
function logLockoutError(cause: unknown) {
  console.error("login lockout:", cause instanceof Error ? cause.message : cause);
}

function isRateLimited(error: AuthErrorLike): boolean {
  return error.status === 429 || (error.code ?? "").includes("rate_limit");
}

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const input = readLoginForm(formData);
  const values = { email: input.email };

  // Checked again here: the browser checks are only for quick feedback (SEC-05).
  const errors = validateLogin(input);
  if (hasErrors(errors)) return { status: "invalid", errors, values };

  // SEC-03 (FF-28): record this attempt, then check the email + IP pair's backoff against the
  // attempts recorded before it, all before calling Supabase Auth. Recording first means a burst
  // of simultaneous requests sees each other. If this fails, sign-in is refused (fail closed).
  const ip = clientIp(await headers());
  let admin: ReturnType<typeof createAdminClient>;
  let attemptId: number;
  try {
    admin = createAdminClient();
    attemptId = await recordAttempt(admin, input.email, ip);
    const lock = await checkLock(admin, input.email, ip, { beforeId: attemptId });
    if (lock.locked) {
      await removeAttempt(admin, attemptId).catch(logLockoutError);
      return { status: "locked", errors: {}, values, retryAfterMinutes: Math.ceil(lock.retryAfterSeconds / 60) };
    }
  } catch (cause) {
    logLockoutError(cause);
    return { status: "unavailable", errors: {}, values };
  }
  // Anything but a wrong password does not count toward the backoff.
  const notAFailure = () => removeAttempt(admin, attemptId).catch(logLockoutError);

  let error: AuthErrorLike | null;
  let destination = "/";
  try {
    const supabase = await createClient();
    const result = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
    error = result.error;
    if (!error && result.data.user) {
      // REQ-ADM-01: a deactivated account is refused even if its Auth ban is missing.
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_active")
        .eq("id", result.data.user.id)
        .maybeSingle();
      if (profile && !profile.is_active) {
        await supabase.auth.signOut();
        await notAFailure();
        return { status: "deactivated", errors: {}, values };
      }
      // REQ-AUTH-02: send each role to its own dashboard. RLS lets a user read only their own role.
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", result.data.user.id)
        .maybeSingle();
      const role = roleRow?.role as Role | undefined;
      if (role && role in DASHBOARD_BY_ROLE) destination = DASHBOARD_BY_ROLE[role];
    }
  } catch {
    await notAFailure();
    return { status: "unavailable", errors: {}, values };
  }

  if (error) {
    // Supabase Auth's own rate limit, on top of the SEC-03 backoff.
    if (isRateLimited(error)) {
      await notAFailure();
      return { status: "locked", errors: {}, values };
    }
    // Checked before the generic 400, which Supabase also uses for an unconfirmed email.
    if (error.code === "email_not_confirmed") {
      await notAFailure();
      return { status: "unconfirmed", errors: {}, values };
    }
    // REQ-ADM-01 (FF-85): the Admin deactivated this account, which bans it in Supabase Auth.
    if (error.code === "user_banned") {
      await notAFailure();
      return { status: "deactivated", errors: {}, values };
    }
    // A wrong password or unknown email: the recorded attempt stays as a failure.
    if (error.code === "invalid_credentials" || error.status === 400) {
      return { status: "wrong-credentials", errors: {}, values };
    }
    await notAFailure();
    return { status: "unavailable", errors: {}, values };
  }

  await clearFailures(admin, input.email, ip).catch(logLockoutError);

  // Blocking another role's pages (route guards) comes with FF-13.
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
