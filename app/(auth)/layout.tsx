import type { ReactNode } from "react";

/** Login and register frame from the FF-05 wireframes: brand panel beside the form on desktop, above it on phones. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 bg-slate-200 p-2.5 sm:p-3 dark:bg-gray-900">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 rounded-3xl bg-white p-4 lg:max-w-none lg:flex-row lg:gap-2 lg:bg-transparent lg:p-0 dark:bg-gray-950 lg:dark:bg-transparent">
        <aside className="flex flex-col justify-between gap-8 rounded-2xl bg-gray-900 p-5 text-white lg:flex-1 lg:rounded-3xl lg:p-8 dark:bg-black">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-gray-900 lg:size-11">
            FF
          </span>
          <div className="flex flex-col gap-2">
            <p className="text-xl font-semibold lg:hidden">Book trusted home services</p>
            <p className="hidden max-w-md text-3xl leading-tight font-semibold lg:block">
              Your online platform for booking and dispatching home services
            </p>
            <p className="text-sm text-gray-300">Catalog • Booking • Dispatch • Payments</p>
          </div>
        </aside>
        <main className="flex flex-1 items-center justify-center lg:rounded-3xl lg:bg-white lg:p-8 dark:lg:bg-gray-950">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>
    </div>
  );
}
