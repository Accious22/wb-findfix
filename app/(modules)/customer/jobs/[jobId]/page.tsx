import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { Card, jobStatusLabel, StatusBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { TIER_LABEL } from "@/lib/booking";
import { getCustomerBooking } from "@/lib/customer-jobs";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { LoadError, requireCustomer } from "../../_components/customer-user";
import { BookingStatusBadge } from "../booking-status-badge";

// Rendered per request for the signed-in user (no generateStaticParams). The shared AppShell
// reads usePathname() outside Suspense, so this page opts out of instant-navigation checks
// (Next 16 route segment config `instant`). Follow-up: a Suspense boundary in AppShell (FF-10).
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/customer/jobs/[jobId]">): Promise<Metadata> {
  const { jobId } = await params;
  const user = await getCurrentUser();
  const booking = user?.role === "customer" ? await getCustomerBooking(user.id, jobId) : null;
  return { title: booking && booking !== "missing" ? booking.ticket : "Booking" };
}

/** FF-21, FF-23 (REQ-CUS-04): one live booking with its status history. */
export default function BookingDetailPage({ params }: PageProps<"/customer/jobs/[jobId]">) {
  return (
    <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading the booking…</p>}>
      <BookingDetail params={params} />
    </Suspense>
  );
}

async function BookingDetail({ params }: { params: PageProps<"/customer/jobs/[jobId]">["params"] }) {
  const { jobId } = await params;
  const customer = await requireCustomer(`/customer/jobs/${jobId}`);
  const booking = await getCustomerBooking(customer.id, jobId);
  // Another customer's job, or one that does not exist, shows the same 404 (REQ-CUS-04 privacy).
  if (booking === "missing") notFound();
  if (!booking) return <LoadError what="This booking" />;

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
            <Row label="Technician">{booking.technicianAssigned ? "Assigned" : "Finding a technician"}</Row>
            {booking.description && <Row label="Your notes">{booking.description}</Row>}
          </dl>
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
