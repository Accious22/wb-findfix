"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOut } from "@/lib/auth-actions";
import type { NavItem } from "@/lib/navigation";
import { cn } from "./cn";

export type AppShellProps = {
  /** Shown next to the logo, for example "Customer". */
  title: string;
  nav: NavItem[];
  /** The signed-in user, shown at the top right (for example a <UserBadge> inside <Suspense>). */
  user: ReactNode;
  /** Optional action at the top right, for example a "New booking" button. */
  action?: ReactNode;
  children: ReactNode;
};

/**
 * Page frame for every role module (FF-10, FF-05 wireframes): a top bar with the logo and title,
 * navigation in the top bar on desktop and as a bottom bar on phones.
 */
export function AppShell({ title, nav, user, action, children }: AppShellProps) {
  const pathname = usePathname();
  // The first item is the module home, so it matches only exactly; others also match their subpages.
  const homeHref = nav[0]?.href;
  const isCurrent = (href: string) => pathname === href || (href !== homeHref && pathname.startsWith(`${href}/`));

  return (
    <div className="flex min-h-full flex-1 flex-col gap-2.5 bg-slate-200 p-2.5 pb-24 sm:gap-3 sm:p-3 md:pb-3 dark:bg-gray-900 print:bg-white print:p-0">
      <header className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 dark:bg-gray-950 print:hidden">
        <Link
          href={nav[0]?.href ?? "/"}
          aria-label="FindFIX home"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-sm font-bold text-white dark:bg-white dark:text-gray-900"
        >
          FF
        </Link>
        <p className="min-w-0 truncate text-lg font-semibold">{title}</p>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} current={isCurrent(item.href)} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {action}
          {user}
          <form action={signOut}>
            <button
              type="submit"
              className="h-9 rounded-lg px-3 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 flex-col rounded-2xl bg-white p-4 sm:p-6 dark:bg-gray-950 print:p-0">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">{children}</div>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-2.5 bottom-2.5 z-40 flex items-center justify-around rounded-2xl bg-white p-1.5 shadow-lg md:hidden dark:bg-gray-950 print:hidden"
      >
        {nav.map((item) => (
          <NavLink key={item.href} item={item} current={isCurrent(item.href)} compact />
        ))}
      </nav>
    </div>
  );
}

function NavLink({ item, current, compact = false }: { item: NavItem; current: boolean; compact?: boolean }) {
  const base = cn(
    "flex items-center justify-center rounded-full px-4 text-sm font-medium transition-colors",
    compact ? "h-11 flex-1 flex-col gap-0 px-2" : "h-9",
  );

  if (!item.available) {
    return (
      <span aria-disabled="true" title="Coming soon" className={cn(base, "cursor-not-allowed text-gray-400 dark:text-gray-500")}>
        {item.label}
        <span className={cn("text-[10px] font-normal", compact ? "leading-none" : "ml-1")}>Soon</span>
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      className={cn(
        base,
        current
          ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
          : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900",
      )}
    >
      {item.label}
    </Link>
  );
}
