import type { ComponentProps } from "react";
import { cn } from "./cn";
import { Field, controlClasses, controlState, describedBy } from "./field";

export type InputProps = Omit<ComponentProps<"input">, "id" | "name"> & {
  /** Used as the input's name, and as its id unless id is given. */
  name: string;
  id?: string;
  label?: string;
  hint?: string;
  error?: string;
};

export function Input({ name, id = name, label, hint, error, required, className, ...props }: InputProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(controlClasses, controlState(error), className)}
        {...props}
      />
    </Field>
  );
}
