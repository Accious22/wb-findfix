"use client";

import { useActionState } from "react";
import { Button, Input, Select } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/navigation";
import { CREATABLE_ROLES } from "@/lib/admin-users";
import { createAccount, type CreateAccountState } from "./actions";

const initialState: CreateAccountState = { status: "idle" };
const roleOptions = CREATABLE_ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role] }));

/** FF-85: the Admin creates a Coordinator or Admin account (REQ-AUTH-01, REQ-ADM-01). */
export function CreateAccountForm() {
  const [state, formAction, pending] = useActionState(createAccount, initialState);
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          name="fullName"
          label="Full name"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={values?.fullName}
          key={`name-${state.status}`}
          error={state.errors?.fullName}
        />
        <Input
          name="email"
          type="email"
          label="Email"
          required
          maxLength={254}
          autoComplete="off"
          defaultValue={values?.email}
          key={`email-${state.status}`}
          error={state.errors?.email}
        />
        <Select
          name="role"
          label="Role"
          required
          options={roleOptions}
          defaultValue={values?.role ?? CREATABLE_ROLES[0]}
          key={`role-${state.status}`}
          error={state.errors?.role}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" disabled={pending} className="sm:self-start">
          {pending ? "Creating…" : "Create account"}
        </Button>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {state.message}
          </p>
        )}
      </div>
      {state.status === "created" && state.temporaryPassword && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
          <p className="font-medium">{state.message}</p>
          <p className="mt-1">
            Temporary password (shown only now):{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono select-all dark:bg-gray-900">{state.temporaryPassword}</code>
          </p>
          <p className="mt-1">Give it to the person privately. They should change it after signing in.</p>
        </div>
      )}
    </form>
  );
}
