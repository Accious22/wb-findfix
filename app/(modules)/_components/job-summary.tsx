import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Card, jobStatusLabel, SampleDataNotice, StatusBadge } from "@/components/ui";
import { TIER_LABEL } from "@/lib/catalog-data";
import { formatSlotDate } from "@/lib/job-changes";
import { getJobSummary, type StaffRole } from "@/lib/job-summary";
import { formatManilaDateTime } from "@/lib/manila-time";
import { mockUserByRole } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";

/** Read-only job page for technicians, coordinators, and admins; where their notifications lead (FF-42). */
export function JobSummary({ role, jobId }: { role: StaffRole; jobId: string }) {
  // The signed-in user replaces the sample one when the jobs tables land (FF-24).
  const job = getJobSummary(role, mockUserByRole[role].id, jobId);
  // A job that is not theirs shows the same 404 as one that does not exist.
  if (!job) notFound();

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">Ticket {job.ticket}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{job.serviceName}</h1>
            <StatusBadge status={job.status} />
            {job.isUrgent && <StatusBadge tone="danger">Urgent</StatusBadge>}
          </div>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Job">
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <Row label="Schedule">
              {formatSlotDate(job.scheduledDate)}, {job.slotStart}–{job.slotEnd}
            </Row>
            <Row label="Address">
              {job.address ? `${job.address}, ${job.areaName}` : `${job.areaName} (full address after you accept)`}
            </Row>
            <Row label="Price">
              {formatCurrency(job.price)}
              {job.tierLevel ? ` · ${TIER_LABEL[job.tierLevel]}` : ""}
            </Row>
            <Row label="Customer">{job.customerName}</Row>
            <Row label="Technician">{job.technicianName ?? "Not assigned yet"}</Row>
            {job.description && <Row label="Customer notes">{job.description}</Row>}
          </dl>
        </Card>

        <Card title="History" description="Every status change, oldest first.">
          <ol className="flex flex-col gap-3 text-sm">
            {job.history.map((entry) => (
              <li key={`${entry.status}-${entry.at}`} className="flex flex-col gap-0.5">
                <span className="font-medium">{jobStatusLabel[entry.status]}</span>
                <span className="text-gray-500 dark:text-gray-400">
                  {formatManilaDateTime(entry.at)} · {entry.actorName}
                </span>
                {entry.note && <span className="text-gray-600 dark:text-gray-400">{entry.note}</span>}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
