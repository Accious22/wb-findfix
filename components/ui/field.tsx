import type { ReactNode } from "react";

/** Label, hint, and error text around a form control. Shared by Input and Select. */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-red-600">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-gray-500 dark:text-gray-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export const controlClasses =
  "h-11 w-full rounded-lg border bg-white px-3 text-base text-gray-900 transition-colors placeholder:text-gray-400 " +
  "focus:outline-2 focus:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-50 " +
  "dark:bg-gray-950 dark:text-gray-100 sm:text-sm";

export function controlState(error?: string): string {
  return error
    ? "border-red-500 focus:outline-red-500"
    : "border-gray-300 focus:outline-blue-600 dark:border-gray-700";
}

export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
