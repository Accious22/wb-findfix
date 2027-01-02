"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui";
import type { AdminActionResult } from "./admin-action";

type Action = (prev: AdminActionResult, form: FormData) => Promise<AdminActionResult>;

/**
 * A small Admin form: hidden fields, the visible fields passed as children, a submit button,
 * and the result message (role="status" or role="alert"). Used by the catalog and area screens.
 */
export function ActionForm({
  action,
  hidden = {},
  submitLabel,
  variant = "primary",
  confirm,
  className,
  children,
}: {
  action: Action;
  hidden?: Record<string, string>;
  submitLabel: string;
  variant?: ButtonVariant;
  /** Asks before submitting, for deactivate and remove. */
  confirm?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } satisfies AdminActionResult);
  return (
    <form
      className={className ?? "flex flex-col gap-3"}
      // Submitted by hand so React does not reset the fields: after an error the Admin keeps
      // what they typed.
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={variant} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        {state.status !== "idle" && state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={state.status === "error" ? "text-sm text-red-700 dark:text-red-400" : "text-sm text-green-700 dark:text-green-400"}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
