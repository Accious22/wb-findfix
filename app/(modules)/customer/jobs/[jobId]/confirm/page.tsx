import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { confirmBlocker, getProofPhotos } from "@/lib/job-completion";
import { mockUserByRole } from "@/lib/mock-data";
import { CompletionHeader, NotAvailable, ProofPhotoGrid } from "../completion-parts";
import { ConfirmForm } from "./confirm-form";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Same paths as the booking detail page.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Confirm completion" };

export default async function ConfirmCompletionPage({ params }: PageProps<"/customer/jobs/[jobId]/confirm">) {
  const { jobId } = await params;
  const booking = getCustomerBooking(customerId, jobId);
  if (!booking) notFound();
  const blocker = confirmBlocker(booking);

  return (
    <>
      <CompletionHeader title="Confirm completion" jobId={jobId} detail={`${booking.serviceName} · ${booking.ticket}`} />
      {blocker ? (
        <NotAvailable jobId={jobId} reason={blocker} />
      ) : (
        <>
          <Card title="Proof of work" description="Photos from your technician. Select one to see it full size.">
            <ProofPhotoGrid photos={getProofPhotos(jobId)} />
          </Card>
          <ConfirmForm jobId={jobId} technicianName={booking.technicianName ?? "your technician"} />
        </>
      )}
    </>
  );
}
