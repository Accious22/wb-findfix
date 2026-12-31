import Link from "next/link";
import { cn } from "@/components/ui";

const LINKS = [
  { href: "/customer/properties", title: "Properties", text: "Every property and unit, with its job history." },
  { href: "/customer/subscriptions", title: "Maintenance plans", text: "Scheduled visits, invoices, and plan changes." },
];

/** Links to the landlord and office screens. Kept off the main menu, which is full on phones. */
export function LandlordLinks() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">For landlords and offices</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={cn(
                "flex min-h-11 flex-col gap-1 rounded-xl border border-gray-200 p-4 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
              )}
            >
              <span className="font-medium">{link.title}</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">{link.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
