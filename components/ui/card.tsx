import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type CardProps = Omit<ComponentProps<"section">, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
  /** Shown at the top right of the header, for example a badge or a button. */
  action?: ReactNode;
  footer?: ReactNode;
};

export function Card({ title, description, action, footer, className, children, ...props }: CardProps) {
  const hasHeader = title || description || action;
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950",
        className,
      )}
      {...props}
    >
      {hasHeader && (
        <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
            {title && <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h3>}
            {description && <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children && <div className="px-4 py-4 sm:px-5">{children}</div>}
      {footer && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 px-4 py-3 sm:px-5 dark:border-gray-800">
          {footer}
        </footer>
      )}
    </section>
  );
}
