import Link from "next/link";
import { buttonClasses, Card, cn, jobStatusLabel, StatusBadge } from "@/components/ui";
import type { CustomerBookingDetail } from "@/lib/customer-jobs";
import { formatSlotDate, type FeeReason, type JobChangeOutcome } from "@/lib/job-changes";
import { formatCurrency } from "@/lib/utils";

/** Pieces shared by the cancel and reschedule screens (FF-41). */

export function BookingSummary({ booking }: { booking: CustomerBookingDetail }) {
  return (
    <Card>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-gray-500 dark:text-gray-400">Booking</dt>
          <dd className="font-medium">
            {booking.serviceName} · {booking.ticket}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-gray-500 dark:text-gray-400">Current schedule</dt>
          <dd className="font-medium">
            {formatSlotDate(booking.scheduled_date)}, {booking.slot_start}–{booking.slot_end}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-gray-500 dark:text-gray-400">Technician</dt>
          <dd className="font-medium">{booking.technicianName ?? "Finding a technician"}</dd>
        </div>
      </dl>
    </Card>
  );
}

/** The fee, shown before the customer confirms (BR-04). */
export function FeeNotice({ fee, feeReason, message }: { fee: number; feeReason: FeeReason; message: string }) {
  const charged = feeReason === "late";
  return (
    <div
      role="note"
      className={cn(
        "flex flex-col gap-1 rounded-xl border p-4 text-sm",
        charged
          ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
          : "border-green-300 bg-green-50 text-green-950 dark:border-green-800 dark:bg-green-950/40 dark:text-green-100",
      )}
    >
      <p className="flex items-baseline justify-between gap-3 font-semibold">
        <span>{charged ? "Cancellation fee" : "No fee"}</span>
        <span className="text-lg tabular-nums">{formatCurrency(fee)}</span>
      </p>
      <p>{message}</p>
    </div>
  );
}

export function NotAllowed({ jobId, reason }: { jobId: string; reason: string }) {
  return (
    <Card>
      <div className="flex flex-col gap-4 text-sm">
        <p>{reason}</p>
        <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary", className: "self-start" })}>
          Back to booking
        </Link>
      </div>
    </Card>
  );
}

/** What changed after a cancel or reschedule: the new status, the history entry, and who was notified. */
export function ChangeResult({ title, jobId, outcome }: { title: string; jobId: string; outcome: JobChangeOutcome }) {
  return (
    <Card>
      <div className="flex flex-col gap-4 text-sm" role="status">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <StatusBadge status={outcome.status} />
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-gray-500 dark:text-gray-400">Status</dt>
            <dd className="font-medium">{jobStatusLabel[outcome.status]}</dd>
          </div>
          {outcome.status !== "cancelled" && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-gray-500 dark:text-gray-400">New schedule</dt>
              <dd className="font-medium">
                {formatSlotDate(outcome.scheduledDate)}, {outcome.slotStart}–{outcome.slotEnd}
              </dd>
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <dt className="text-gray-500 dark:text-gray-400">Fee</dt>
            <dd className="font-medium">{outcome.fee > 0 ? formatCurrency(outcome.fee) : "None"}</dd>
          </div>
        </dl>
        {outcome.history.note && <p className="text-gray-600 dark:text-gray-400">{outcome.history.note}</p>}
        <div className="flex flex-col gap-2">
          <p className="font-medium">Notifications sent</p>
          <ul className="flex flex-col gap-2">
            {outcome.notifications.map((n) => (
              <li key={n.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                <p className="font-medium">{n.title}</p>
                <p className="text-gray-600 dark:text-gray-400">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Sample data: nothing is saved until the jobs tables are connected, so My jobs still shows the old details.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
            Back to booking
          </Link>
          <Link href="/customer/jobs" className={buttonClasses({ variant: "ghost" })}>
            My jobs
          </Link>
        </div>
      </div>
    </Card>
  );
}
