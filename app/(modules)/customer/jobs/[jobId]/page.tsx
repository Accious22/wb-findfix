import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { buttonClasses, Card, jobStatusLabel, SampleDataNotice, StatusBadge } from "@/components/ui";
import { TIER_LABEL } from "@/lib/catalog-data";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { CHANGEABLE_STATUSES } from "@/lib/job-changes";
import { mockUserByRole } from "@/lib/mock-data";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { BookingStatusBadge } from "../booking-status-badge";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Pre-renders the sample customer's bookings. Remove once FF-13 sessions are wired into pages,
// because each customer's job list then depends on who is signed in.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export async function generateMetadata({ params }: PageProps<"/customer/jobs/[jobId]">): Promise<Metadata> {
  const { jobId } = await params;
  return { title: getCustomerBooking(customerId, jobId)?.ticket ?? "Booking" };
}

export default async function BookingDetailPage({ params }: PageProps<"/customer/jobs/[jobId]">) {
  const { jobId } = await params;
  // Another customer's job, or one that does not exist, shows the same 404 (REQ-CUS-04 privacy).
  const booking = getCustomerBooking(customerId, jobId);
  if (!booking) notFound();

  return (
    <>
      <Link
        href="/customer/jobs"
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← My jobs
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">Ticket {booking.ticket}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{booking.serviceName}</h1>
            <BookingStatusBadge status={booking.status} />
          </div>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Booking">
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <Row label="Price">
              <span className="flex items-center gap-2">
                <span className="text-lg font-semibold tabular-nums">{formatCurrency(booking.price_snapshot)}</span>
                <StatusBadge tone="info">Fixed price</StatusBadge>
              </span>
            </Row>
            {booking.tierLevel && (
              <Row label="Option">
                {TIER_LABEL[booking.tierLevel]}
                {booking.warrantyDays ? ` · ${booking.warrantyDays}-day warranty` : ""}
              </Row>
            )}
            <Row label="Address">
              {booking.address}, {booking.areaName}
            </Row>
            <Row label="Schedule">
              {formatDate(booking.scheduled_date)}, {booking.slot_start}–{booking.slot_end}
            </Row>
            <Row label="Technician">{booking.technicianName ?? "Finding a technician"}</Row>
            {booking.description && <Row label="Your notes">{booking.description}</Row>}
          </dl>
          {/* FF-41: the fee and the free slots are checked on each screen, since they depend on the time. */}
          {CHANGEABLE_STATUSES.includes(booking.status) && (
            <div className="mt-4 flex flex-col gap-2 border-t border-gray-200 pt-4 sm:flex-row dark:border-gray-800">
              <Link href={`/customer/jobs/${booking.id}/reschedule`} className={buttonClasses({ variant: "secondary" })}>
                Reschedule
              </Link>
              <Link
                href={`/customer/jobs/${booking.id}/cancel`}
                className={buttonClasses({ variant: "ghost", className: "text-red-600 dark:text-red-400" })}
              >
                Cancel booking
              </Link>
            </div>
          )}
        </Card>

        <Card title="History" description="Every status change, oldest first.">
          {booking.history.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No updates yet.</p>
          ) : (
            <ol className="flex flex-col">
              {booking.history.map((entry, index) => (
                <li key={`${entry.to_status}-${entry.created_at}`} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < booking.history.length - 1 && (
                    <span aria-hidden="true" className="absolute top-3 left-[5px] h-full w-px bg-gray-200 dark:bg-gray-800" />
                  )}
                  <span
                    aria-hidden="true"
                    className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-white bg-gray-900 dark:border-gray-950 dark:bg-white"
                  />
                  <div className="flex flex-col gap-0.5 text-sm">
                    <p className="font-medium">{jobStatusLabel[entry.to_status]}</p>
                    <p className="text-gray-500 dark:text-gray-400">
                      {formatDateTime(entry.created_at)} · {entry.actorName}
                    </p>
                    {entry.note && <p className="text-gray-600 dark:text-gray-400">{entry.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
