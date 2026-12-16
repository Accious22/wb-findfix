"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClasses, cn } from "@/components/ui";
import type { BookingFilter, CustomerBooking } from "@/lib/customer-jobs";
import { TIER_LABEL } from "@/lib/catalog-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BookingStatusBadge } from "./booking-status-badge";

const TABS: { id: BookingFilter; label: string }[] = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

/** Active, Completed, and Cancelled tabs over the customer's bookings (FF-05 job list wireframe). */
export function BookingList({ bookings }: { bookings: CustomerBooking[] }) {
  const [tab, setTab] = useState<BookingFilter>("active");
  const shown = bookings.filter((booking) => booking.filter === tab);

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Booking status" className="flex gap-2 overflow-x-auto p-1">
        {TABS.map((t) => {
          const count = bookings.filter((b) => b.filter === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`bookings-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="bookings-panel"
              onClick={() => setTab(t.id)}
              className={cn(
                "h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                tab === t.id
                  ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                  : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
              )}
            >
              {t.label} <span className="ml-1 opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="bookings-panel" aria-labelledby={`bookings-tab-${tab}`}>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            {tab === "active" ? "No active bookings. " : `No ${tab} bookings yet.`}
            {tab === "active" && (
              <Link href="/customer/book" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                Book a service
              </Link>
            )}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{booking.serviceName}</h2>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {booking.ticket} · {formatDate(booking.scheduled_date)}, {booking.slot_start}–{booking.slot_end}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {booking.tierLevel ? `${TIER_LABEL[booking.tierLevel]} · ` : ""}
                    {formatCurrency(booking.price_snapshot)} · Technician: {booking.technicianName ?? "finding one"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {booking.filter === "active" && (
                    <Link href={`/customer/jobs/${booking.id}/track`} className={buttonClasses()}>
                      Track
                    </Link>
                  )}
                  <Link href={`/customer/jobs/${booking.id}`} className={buttonClasses({ variant: "secondary" })}>
                    Details
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
