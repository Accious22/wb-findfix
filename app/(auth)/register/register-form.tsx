"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { Button, cn, Input } from "@/components/ui";
import {
  hasErrors,
  PASSWORD_MIN_LENGTH,
  readRegisterForm,
  validateRegister,
  type FieldErrors,
  type RegisterField,
} from "@/lib/auth-validation";
import { register, type RegisterState } from "../actions";
import { FormAlert } from "../_components/form-alert";

const initialState: RegisterState = {
  status: "idle",
  errors: {},
  values: { accountType: "customer", firstName: "", lastName: "", email: "", phone: "" },
};

const messages: Partial<Record<RegisterState["status"], string>> = {
  exists: "An account with this email already exists. Log in instead.",
  locked: "Too many attempts. Please wait a few minutes and try again.",
  unavailable: "We couldn't create your account right now. Please try again in a moment.",
};

const accountTypes = [
  { value: "customer", label: "Customer" },
  { value: "technician", label: "Technician" },
] as const;

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(register, initialState);
  const [clientErrors, setClientErrors] = useState<FieldErrors<RegisterField> | null>(null);
  const [accountType, setAccountType] = useState(state.values.accountType);

  const errors = clientErrors ?? state.errors;
  const message = clientErrors ? undefined : messages[state.status];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const found = validateRegister(readRegisterForm(new FormData(event.currentTarget)));
    if (hasErrors(found)) {
      event.preventDefault();
      setClientErrors(found);
    } else {
      setClientErrors(null);
    }
  }

  if (state.status === "registered") {
    return (
      <div className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Check your email</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          We sent a confirmation link to <span className="font-medium">{state.values.email}</span>. Open it to finish
          creating your account.
          {state.values.accountType === "technician" &&
            " Your account starts as a customer account; the Admin will review your technician application."}
        </p>
        <Link href="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Create your account</h1>

      <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {message && <FormAlert>{message}</FormAlert>}

        <fieldset className="flex gap-2">
          <legend className="sr-only">Account type</legend>
          {accountTypes.map((type) => (
            <label
              key={type.value}
              className={cn(
                "flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600",
                accountType === type.value
                  ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                  : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
              )}
            >
              <input
                type="radio"
                name="accountType"
                value={type.value}
                // Not "checked": React resets the form after each submit, which would put a controlled
                // radio back on Customer while Technician still looks selected.
                defaultChecked={state.values.accountType === type.value}
                onChange={() => setAccountType(type.value)}
                className="sr-only"
              />
              {type.label}
            </label>
          ))}
        </fieldset>
        {accountType === "technician" && (
          <p className="-mt-2 text-sm text-gray-500 dark:text-gray-400">
            Technician accounts are approved by the Admin after vetting. Register here, and the Admin will review your
            application.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="firstName"
            label="First name"
            placeholder="Juan"
            autoComplete="given-name"
            defaultValue={state.values.firstName}
            error={errors.firstName}
            required
          />
          <Input
            name="lastName"
            label="Last name"
            placeholder="Dela Cruz"
            autoComplete="family-name"
            defaultValue={state.values.lastName}
            error={errors.lastName}
            required
          />
        </div>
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
          name="phone"
          type="tel"
          label="Mobile number"
          placeholder="0917 123 4567"
          autoComplete="tel"
          inputMode="tel"
          defaultValue={state.values.phone}
          error={errors.phone}
          required
        />
        <Input
          name="password"
          type="password"
          label="Password"
          placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
          autoComplete="new-password"
          hint="Use at least one letter and one number."
          error={errors.password}
          required
        />

        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
            <input
              type="checkbox"
              name="terms"
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? "terms-error" : undefined}
              className="mt-0.5 size-4 shrink-0 accent-blue-600"
            />
            I agree to the Terms and Privacy Policy
          </label>
          {errors.terms && (
            <p id="terms-error" className="text-sm text-red-600 dark:text-red-400">
              {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" fullWidth loading={pending}>
          {pending ? "Creating account" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        Have an account?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Log in
        </Link>
      </p>
    </div>
  );
}
