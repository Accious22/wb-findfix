import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses, SampleDataNotice } from "@/components/ui";
import { getCustomerBookings } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { BookingList } from "./booking-list";

export const metadata: Metadata = { title: "My jobs" };

export default function MyJobsPage() {
  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const bookings = getCustomerBookings(mockUserByRole.customer.id);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">My jobs</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Newest bookings first.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SampleDataNotice />
          <Link href="/customer/book" className={buttonClasses({ className: "shrink-0 whitespace-nowrap" })}>
            + New booking
          </Link>
        </div>
      </div>
      <BookingList bookings={bookings} />
    </>
  );
}
