import Link from "next/link";

const modules = [
  { href: "/customer", label: "Customer" },
  { href: "/technician", label: "Technician" },
  { href: "/coordinator", label: "Coordinator" },
  { href: "/admin", label: "Admin" },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">FindFIX</h1>
        <p className="max-w-xl text-lg text-gray-600 dark:text-gray-400">
          Verified on-demand home and tech repair. Fixed upfront prices, vetted local technicians, and a service
          warranty.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/login"
          className="flex h-11 items-center justify-center rounded-lg bg-blue-600 px-5 font-medium text-white transition-colors hover:bg-blue-700"
        >
          Log in
        </Link>
        <Link
          href="/register"
          className="flex h-11 items-center justify-center rounded-lg border border-gray-300 px-5 font-medium transition-colors hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900"
        >
          Create an account
        </Link>
      </div>

      <nav aria-label="Modules" className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">Modules (shells, built in later sprints)</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {modules.map((module) => (
            <li key={module.href}>
              <Link
                href={module.href}
                className="flex h-11 items-center justify-center rounded-lg border border-gray-200 text-sm transition-colors hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900"
              >
                {module.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Link href="/ui-demo" className="text-sm text-gray-500 underline-offset-4 hover:underline dark:text-gray-400">
        UI components demo
      </Link>
    </main>
  );
}
