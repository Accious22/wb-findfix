import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SampleDataNotice } from "@/components/ui";
import { getCustomerBookings } from "@/lib/customer-jobs";
import { getCustomerJobTracker } from "@/lib/job-tracker";
import { mockUserByRole } from "@/lib/mock-data";
import { JobTracker } from "./job-tracker";

// The signed-in customer replaces the sample customer when the jobs tables land (FF-24),
// the same as the My jobs pages.
const customerId = mockUserByRole.customer.id;

export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export async function generateMetadata({ params }: PageProps<"/customer/jobs/[jobId]/track">): Promise<Metadata> {
  const { jobId } = await params;
  const tracker = getCustomerJobTracker(customerId, jobId);
  return { title: tracker ? `Track ${tracker.ticket}` : "Track job" };
}

/** Customer job tracker with status timeline (FF-40, REQ-CUS-05, REQ-BKG-07, REQ-NTF-03). */
export default async function TrackJobPage({ params }: PageProps<"/customer/jobs/[jobId]/track">) {
  const { jobId } = await params;
  // Another customer's job, or one that does not exist, shows the same 404 (REQ-CUS-04 privacy).
  const tracker = getCustomerJobTracker(customerId, jobId);
  if (!tracker) notFound();

  return (
    <>
      <SampleDataNotice className="self-start" />
      <JobTracker initial={tracker} allowSimulation={process.env.NODE_ENV === "development"} />
    </>
  );
}
