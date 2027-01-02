import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui";
import { getCustomerBookings } from "@/lib/customer-jobs";
import { LoadError, requireCustomer } from "../_components/customer-user";
import { BookingList } from "./booking-list";

export const metadata: Metadata = { title: "My jobs" };

/** FF-21, FF-23 (REQ-CUS-04): the signed-in customer's bookings, live. */
export default function MyJobsPage() {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">My jobs</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Newest bookings first.</p>
        </div>
        <Link href="/customer/book" className={buttonClasses({ className: "shrink-0 self-start whitespace-nowrap sm:self-auto" })}>
          + New booking
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading your bookings…</p>}>
        <MyJobs />
      </Suspense>
    </>
  );
}

async function MyJobs() {
  const customer = await requireCustomer("/customer/jobs");
  const bookings = await getCustomerBookings(customer.id);
  if (!bookings) return <LoadError what="Your bookings" />;
  return <BookingList bookings={bookings} />;
}
