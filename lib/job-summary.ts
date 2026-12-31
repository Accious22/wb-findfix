/**
 * Read-only job summary for technicians, coordinators, and admins (FF-42), so a notification can
 * open its job in every role. Customers have their own booking page (lib/customer-jobs.ts).
 * Reads lib/mock-data.ts until the jobs tables land (FF-24).
 */

import {
  mockAreas,
  mockJobs,
  mockJobStatusHistory,
  mockProperties,
  mockServices,
  mockTiers,
  mockUsers,
} from "@/lib/mock-data";
import { getNotifications } from "@/lib/notify";
import type { Id, Job, JobStatus, Role, TierLevel, Timestamp } from "@/types";

export type StaffRole = Exclude<Role, "customer">;

export type JobSummaryData = {
  ticket: string;
  status: JobStatus;
  isUrgent: boolean;
  serviceName: string;
  tierLevel: TierLevel | null;
  price: number;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  areaName: string;
  /** Null when this viewer may not see it yet: a technician sees it only on their own job. */
  address: string | null;
  customerName: string;
  technicianName: string | null;
  description: string | null;
  /** Oldest first. */
  history: { status: JobStatus; at: Timestamp; actorName: string; note: string | null }[];
};

function nameOf(userId: Id | null): string | null {
  return userId ? (mockUsers.find((user) => user.id === userId)?.full_name ?? "FindFIX staff") : null;
}

/**
 * Coordinators and admins read every job (SRS Section 2.1). A technician reads the jobs assigned
 * to them and the ones they were notified about, for example an offer.
 */
function canRead(role: StaffRole, userId: Id, job: Job): boolean {
  if (role !== "technician") return true;
  return job.technician_id === userId || getNotifications(role, userId).some((n) => n.job_id === job.id);
}

/** The jobs this user can open, for generateStaticParams. */
export function readableJobIds(role: StaffRole, userId: Id): Id[] {
  return mockJobs.filter((job) => canRead(role, userId, job)).map((job) => job.id);
}

/** One job as this user may see it, or null when it does not exist or is not theirs to read. */
export function getJobSummary(role: StaffRole, userId: Id, jobId: Id): JobSummaryData | null {
  const job: Job | undefined = mockJobs.find((j) => j.id === jobId);
  if (!job || !canRead(role, userId, job)) return null;

  const tier = mockTiers.find((t) => t.id === job.service_tier_id);
  const property = mockProperties.find((p) => p.id === job.property_id);
  // FF-43: the address is shown only after the technician accepts.
  const showAddress = role !== "technician" || job.technician_id === userId;

  return {
    ticket: job.ticket,
    status: job.status,
    isUrgent: job.is_urgent,
    serviceName: mockServices.find((s) => s.id === tier?.service_id)?.name ?? "Service",
    tierLevel: tier?.level ?? null,
    price: job.price_snapshot,
    scheduledDate: job.scheduled_date,
    slotStart: job.slot_start,
    slotEnd: job.slot_end,
    areaName: mockAreas.find((a) => a.id === property?.area_id)?.name ?? "-",
    address: showAddress ? (property?.address_line ?? "-") : null,
    customerName: nameOf(job.customer_id) ?? "-",
    technicianName: nameOf(job.technician_id),
    description: job.description,
    history: mockJobStatusHistory
      .filter((entry) => entry.job_id === job.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((entry) => ({
        status: entry.to_status,
        at: entry.created_at,
        actorName: nameOf(entry.actor_id) ?? "FindFIX",
        note: entry.note,
      })),
  };
}
