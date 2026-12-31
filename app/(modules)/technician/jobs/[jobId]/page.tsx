import type { Metadata } from "next";
import { readableJobIds } from "@/lib/job-summary";
import { mockUserByRole } from "@/lib/mock-data";
import { JobSummary } from "../../../_components/job-summary";

export const metadata: Metadata = { title: "Job" };

// Pre-renders the sample jobs. Remove once the jobs tables land (FF-24).
export function generateStaticParams() {
  return readableJobIds("technician", mockUserByRole.technician.id).map((jobId) => ({ jobId }));
}

export default async function TechnicianJobPage({ params }: PageProps<"/technician/jobs/[jobId]">) {
  const { jobId } = await params;
  return <JobSummary role="technician" jobId={jobId} />;
}
