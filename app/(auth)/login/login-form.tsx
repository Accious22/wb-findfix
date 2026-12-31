"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState, type FormEvent } from "react";
import { Button, Input, useToast } from "@/components/ui";
import { hasErrors, readLoginForm, validateLogin, type FieldErrors, type LoginField } from "@/lib/auth-validation";
import { login, type LoginState } from "../actions";
import { FormAlert } from "../_components/form-alert";

const initialState: LoginState = { status: "idle", errors: {}, values: { email: "" } };

const messages: Partial<Record<LoginState["status"], string>> = {
  "wrong-credentials": "That email and password don't match. Check them and try again.",
  deactivated: "This account has been deactivated. Contact the Admin if you think this is a mistake.",
  unconfirmed: "Check your email to confirm your account.",
  locked: "Too many sign-in attempts. Your account is locked for a few minutes; try again later.",
  unavailable: "We couldn't sign you in right now. Please try again in a moment.",
};

/** Sends the ?next= page set by proxy.ts to the login action, which checks it. */
function NextField() {
  const next = useSearchParams().get("next");
  return next ? <input type="hidden" name="next" value={next} /> : null;
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [clientErrors, setClientErrors] = useState<FieldErrors<LoginField> | null>(null);
  const { toast } = useToast();

  // Browser errors show until the next submit; after that the server's answer wins.
  const errors = clientErrors ?? state.errors;
  const message = clientErrors ? undefined : messages[state.status];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const found = validateLogin(readLoginForm(new FormData(event.currentTarget)));
    if (hasErrors(found)) {
      event.preventDefault();
      setClientErrors(found);
    } else {
      setClientErrors(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome to FindFIX!</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Enter your details to log in</p>
      </div>

      <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {message && <FormAlert>{message}</FormAlert>}
        {/* Reads the URL, so only this field waits for the request; the form itself stays static. */}
        <Suspense fallback={null}>
          <NextField />
        </Suspense>
        <Input
          name="email"
          type="email"
          label="Email"
          placeholder="you@email.com"
          autoComplete="email"
          defaultValue={state.values.email}
          error={errors.email}
          required
        />
        <Input
          name="password"
          type="password"
          label="Password"
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password}
          required
        />
        <button
          type="button"
          onClick={() =>
            toast({ title: "Password reset is coming soon", description: "For now, ask the Admin to reset it.", tone: "info" })
          }
          className="flex min-h-11 items-center self-start text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Forgot password?
        </button>
        <Button type="submit" size="lg" fullWidth loading={pending}>
          {pending ? "Logging in" : "Log in"}
        </Button>
      </form>

      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        No account?{" "}
        <Link href="/register" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Register
        </Link>
      </p>
    </div>
  );
}
