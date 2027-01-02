import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

/** The signed-in customer, or a redirect to sign in (proxy.ts also guards these routes). */
export async function requireCustomer(next: string) {
  const user = await getCurrentUser();
  if (user?.role !== "customer") redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export function LoadError({ what }: { what: string }) {
  return (
    <p role="alert" className="text-sm text-red-700 dark:text-red-400">
      {what} could not be loaded. Please refresh the page.
    </p>
  );
}
