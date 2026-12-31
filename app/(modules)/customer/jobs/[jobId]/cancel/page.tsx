import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SampleDataNotice } from "@/components/ui";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { changePolicy, currentCustomerId, feeMessage, findCustomerJob } from "@/lib/job-changes";
import { BookingSummary, NotAllowed } from "../change-parts";
import { CancelForm } from "./cancel-form";

// Same paths as the booking detail page, so the page shell is prerendered.
export function generateStaticParams() {
  return getCustomerBookings(currentCustomerId()).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Cancel booking" };

export default function CancelBookingPage({ params }: PageProps<"/customer/jobs/[jobId]/cancel">) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Cancel booking</h1>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      {/* The fee depends on the current time, so this part renders per request. */}
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <CancelScreen params={params} />
      </Suspense>
    </>
  );
}

async function CancelScreen({ params }: { params: Promise<{ jobId: string }> }) {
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
        <CancelForm jobId={jobId} fee={policy.fee} feeReason={policy.feeReason} feeMessage={feeMessage(policy, "cancel")} />
      ) : (
        <NotAllowed jobId={jobId} reason={policy.reason} />
      )}
    </>
  );
}
