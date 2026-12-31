import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SampleDataNotice } from "@/components/ui";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { changePolicy, currentCustomerId, feeMessage, findCustomerJob, rescheduleSlots } from "@/lib/job-changes";
import { BookingSummary, NotAllowed } from "../change-parts";
import { RescheduleForm } from "./reschedule-form";

// Same paths as the booking detail page, so the page shell is prerendered.
export function generateStaticParams() {
  return getCustomerBookings(currentCustomerId()).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Reschedule booking" };

export default function RescheduleBookingPage({ params }: PageProps<"/customer/jobs/[jobId]/reschedule">) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Reschedule booking</h1>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      {/* The fee and the free slots depend on the current time, so this part renders per request. */}
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <RescheduleScreen params={params} />
      </Suspense>
    </>
  );
}

async function RescheduleScreen({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  await connection();
  const customerId = currentCustomerId();
  const booking = getCustomerBooking(customerId, jobId);
  const job = findCustomerJob(customerId, jobId);
  if (!booking || !job) notFound();
  const policy = changePolicy(job);

  return (
    <>
      <Link
        href={`/customer/jobs/${jobId}`}
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Back to booking
      </Link>
      <BookingSummary booking={booking} />
      {policy.allowed ? (
        <RescheduleForm
          jobId={jobId}
          hasTechnician={job.technician_id !== null}
          slots={rescheduleSlots(job)}
          fee={policy.fee}
          feeReason={policy.feeReason}
          feeMessage={feeMessage(policy, "reschedule")}
        />
      ) : (
        <NotAllowed jobId={jobId} reason={policy.reason} />
      )}
    </>
  );
}
