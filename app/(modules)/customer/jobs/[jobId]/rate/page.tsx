import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { rateBlocker } from "@/lib/job-completion";
import { mockUserByRole } from "@/lib/mock-data";
import { CompletionHeader, NotAvailable } from "../completion-parts";
import { RateForm } from "./rate-form";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Same paths as the booking detail page.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Rate technician" };

export default async function RateJobPage({ params }: PageProps<"/customer/jobs/[jobId]/rate">) {
  const { jobId } = await params;
  const booking = getCustomerBooking(customerId, jobId);
  if (!booking) notFound();
  const blocker = rateBlocker(booking);

  return (
    <>
      <CompletionHeader title="Rate your technician" jobId={jobId} detail={`${booking.serviceName} · ${booking.ticket}`} />
      {blocker ? (
        <NotAvailable jobId={jobId} reason={blocker} />
      ) : (
        <RateForm jobId={jobId} technicianName={booking.technicianName ?? "your technician"} />
      )}
    </>
  );
}
