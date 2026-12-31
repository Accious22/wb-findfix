import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleDataNotice } from "@/components/ui";
import { TIER_LABEL } from "@/lib/catalog-data";
import { getCustomerBookings } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { PAYMENT_METHOD_LABEL } from "@/lib/payment-rules";
import { getJobPayments, getReceipt } from "@/lib/payments";
import { formatCalendarDay, formatCurrency, formatManilaDateTime } from "@/lib/utils";
import { PrintButton } from "./print-button";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// The sample customer's verified payments. Remove once FF-13 sessions are wired into pages.
export function generateStaticParams() {
  return getCustomerBookings(customerId).flatMap(({ id }) =>
    (getJobPayments(customerId, id)?.payments ?? [])
      .filter((payment) => payment.status === "verified")
      .map((payment) => ({ jobId: id, paymentId: payment.id })),
  );
}

type Props = PageProps<"/customer/jobs/[jobId]/receipt/[paymentId]">;

/** Also the suggested file name when the customer saves the page as a PDF. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jobId, paymentId } = await params;
  const receipt = getReceipt(customerId, jobId, paymentId);
  return { title: receipt ? `Receipt ${receipt.payment.receipt_no}` : "Receipt" };
}

export default async function ReceiptPage({ params }: Props) {
  const { jobId, paymentId } = await params;
  // A payment that is not verified, or belongs to someone else, has no receipt.
  const receipt = getReceipt(customerId, jobId, paymentId);
  if (!receipt) notFound();
  const { payment, booking, customerName, verifiedByName, approvedCharges } = receipt;

  const details: [string, string][] = [
    ["Received from", customerName],
    ["Ticket", booking.ticket],
    ["Service date", `${formatCalendarDay(booking.scheduled_date)}, ${booking.slot_start}–${booking.slot_end}`],
    ["Service address", `${booking.address}, ${booking.areaName}`],
    ["Technician", booking.technicianName ?? "-"],
    ["Payment method", PAYMENT_METHOD_LABEL[payment.method]],
    ...(payment.reference_no ? [["Reference number", payment.reference_no] as [string, string]] : []),
    ["Verified", `${formatManilaDateTime(payment.verified_at)} by ${verifiedByName}`],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/customer/jobs/${booking.id}`}
          className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
        >
          ← Back to booking
        </Link>
        <PrintButton />
      </div>

      {/* Always black on white, so it prints the same from a phone in dark mode. */}
      <article className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-xl border border-gray-300 bg-white p-5 text-sm text-gray-900 sm:p-8 print:max-w-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-300 pb-5">
          <div>
            <p className="text-lg font-bold">FindFIX</p>
            <h1 className="text-2xl font-semibold tracking-tight">Payment receipt</h1>
          </div>
          <dl className="sm:text-right">
            <dt className="text-gray-600">Receipt number</dt>
            <dd className="font-semibold tabular-nums">{payment.receipt_no}</dd>
          </dl>
        </header>

        {/* Printed too, so a sample receipt cannot pass for a real one. */}
        <SampleDataNotice className="self-start" />

        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-gray-600">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>

        <table className="w-full border-collapse text-left">
          <caption className="sr-only">What this payment covers</caption>
          <thead>
            <tr className="border-b border-gray-300 text-gray-600">
              <th scope="col" className="py-2 pr-3 font-medium">
                Description
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-200">
              <td className="py-2 pr-3">
                {booking.serviceName}
                {booking.tierLevel ? `, ${TIER_LABEL[booking.tierLevel]}` : ""}
              </td>
              <td className="py-2 text-right tabular-nums">{formatCurrency(booking.price_snapshot)}</td>
            </tr>
            {approvedCharges.map((order) => (
              <tr key={order.id} className="border-b border-gray-200">
                <td className="py-2 pr-3">Extra charge: {order.reason}</td>
                <td className="py-2 text-right tabular-nums">{formatCurrency(order.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pt-3 pr-3 text-base font-semibold">
                Total paid
              </th>
              <td className="pt-3 text-right text-base font-semibold tabular-nums">{formatCurrency(payment.amount)}</td>
            </tr>
          </tfoot>
        </table>
      </article>
    </>
  );
}
