import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses, Card, SampleDataNotice, StatusBadge } from "@/components/ui";
import { getJobChangeOrders } from "@/lib/change-orders";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { formatCurrency, formatManilaDateTime } from "@/lib/utils";
import { DecisionForm } from "./decision-form";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Same paths as the booking detail page. Remove once FF-13 sessions are wired into pages.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Extra charge" };

export default async function ChangeOrderPage({ params }: PageProps<"/customer/jobs/[jobId]/change-order">) {
  const { jobId } = await params;
  const booking = getCustomerBooking(customerId, jobId);
  const changeOrders = getJobChangeOrders(customerId, jobId);
  if (!booking || !changeOrders) notFound();
  const { pending, orders, currentTotal, job } = changeOrders;
  const approved = orders.filter((order) => order.status === "approved");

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
          <h1 className="text-2xl font-semibold tracking-tight">Extra charge</h1>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      {!pending ? (
        <Card>
          <div className="flex flex-col gap-4 text-sm">
            <p>No extra charge is waiting for your decision on this booking.</p>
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
          <Card
            title="What your technician found"
            description={`${pending.proposedByName} · ${formatManilaDateTime(pending.created_at)}`}
            action={<StatusBadge tone="warning">Needs your decision</StatusBadge>}
          >
            <div className="flex flex-col gap-4 text-sm">
              <p className="break-words">{pending.reason}</p>
              {pending.photoUrl ? (
                <Image
                  src={pending.photoUrl}
                  alt="Photo from your technician of the problem found"
                  width={640}
                  height={400}
                  // Signed URLs from the private bucket expire, so the image optimizer must not cache them.
                  unoptimized
                  className="h-auto w-full rounded-lg border border-gray-200 dark:border-gray-800"
                />
              ) : (
                <p className="rounded-lg border border-dashed border-gray-300 p-4 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                  Your technician did not add a photo.
                </p>
              )}
            </div>
          </Card>

          <Card title="Your new total">
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-sm">
                <Line label="Booked price" amount={job.price_snapshot} />
                {approved.map((order) => (
                  <Line key={order.id} label="Extra charge approved earlier" amount={order.amount} />
                ))}
                <Line label="This extra charge" amount={pending.amount} strong prefix="+" />
                <div className="flex items-baseline justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
                  <dt className="font-semibold">New total if you approve</dt>
                  <dd className="text-xl font-semibold tabular-nums">{formatCurrency(currentTotal + pending.amount)}</dd>
                </div>
              </dl>
              <DecisionForm jobId={job.id} orderId={pending.id} amount={pending.amount} currentTotal={currentTotal} />
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function Line({ label, amount, strong = false, prefix = "" }: { label: string; amount: number; strong?: boolean; prefix?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={strong ? "font-medium" : "text-gray-600 dark:text-gray-400"}>{label}</dt>
      <dd className={strong ? "font-medium tabular-nums" : "tabular-nums"}>
        {prefix}
        {formatCurrency(amount)}
      </dd>
    </div>
  );
}
