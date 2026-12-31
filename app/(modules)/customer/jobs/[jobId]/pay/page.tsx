import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses, Card, SampleDataNotice } from "@/components/ui";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { getJobPayments } from "@/lib/payments";
import { formatCurrency } from "@/lib/utils";
import { PaymentForm } from "./payment-form";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Same paths as the booking detail page. Remove once FF-13 sessions are wired into pages.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Submit payment" };

export default async function PayPage({ params }: PageProps<"/customer/jobs/[jobId]/pay">) {
  const { jobId } = await params;
  const booking = getCustomerBooking(customerId, jobId);
  const jobPayments = getJobPayments(customerId, jobId);
  if (!booking || !jobPayments) notFound();
  const { job, amountDue, approvedCharges, payments, submission } = jobPayments;
  const rejected = payments[0]?.status === "rejected" ? payments[0] : null;

  return (
    <>
      <Link
        href={`/customer/jobs/${job.id}`}
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Back to booking
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {booking.serviceName} · {booking.ticket}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Submit payment</h1>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      {!submission.allowed ? (
        <Card>
          <div className="flex flex-col gap-4 text-sm">
            <p>{submission.reason}</p>
            <Link
              href={`/customer/jobs/${job.id}`}
              className={buttonClasses({ variant: "secondary", className: "self-start" })}
            >
              Back to booking
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Card title="Amount due">
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600 dark:text-gray-400">Booked price</dt>
                <dd className="tabular-nums">{formatCurrency(job.price_snapshot)}</dd>
              </div>
              {approvedCharges.map((order) => (
                <div key={order.id} className="flex justify-between gap-3">
                  <dt className="min-w-0 break-words text-gray-600 dark:text-gray-400">Extra charge: {order.reason}</dt>
                  <dd className="tabular-nums">{formatCurrency(order.amount)}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
                <dt className="font-semibold">Total</dt>
                <dd className="text-xl font-semibold tabular-nums">{formatCurrency(amountDue)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="How did you pay?" description="We check every payment by hand, then send you a receipt.">
            {rejected && (
              <p className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
                Your last payment was rejected. {rejected.rejection_reason}
              </p>
            )}
            <PaymentForm jobId={job.id} amountDue={amountDue} />
          </Card>
        </div>
      )}
    </>
  );
}
