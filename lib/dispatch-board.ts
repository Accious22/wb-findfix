/**
 * Coordinator dispatch board (FF-34; REQ-COR-02, REQ-BKG-04).
 * Pure helpers, so the board can run them in the browser now and a server action can run the
 * same checks once the jobs and dispatch_offers tables land (FF-24, FF-37). Reads
 * lib/mock-data.ts only in getDispatchData(); keep the shapes when it moves to Supabase.
 */

import {
  mockAreas,
  mockJobStatusHistory,
  mockJobs,
  mockProperties,
  mockServices,
  mockTechnicianServiceAreas,
  mockTechnicianSkills,
  mockTechnicians,
  mockTiers,
  mockUsers,
} from "@/lib/mock-data";
import type { Id, JobStatus, TechnicianStatus } from "@/types";

export type DispatchLane = "escalated" | "unassigned" | "at_risk";

export const DISPATCH_LANES: { id: DispatchLane; label: string; hint: string }[] = [
  { id: "escalated", label: "Escalated", hint: "Three offers failed. Assign a technician by hand." },
  { id: "unassigned", label: "Unassigned", hint: "Waiting for a technician to accept an offer." },
  { id: "at_risk", label: "At risk", hint: "Starts soon and the technician is not on the way." },
];

/**
 * A job is at risk when it is Assigned (the technician has not set En Route) and its slot starts
 * within this many hours, or has already started. The SRS doesn't define "at risk"; this is the
 * board's working rule until the team agrees on one.
 */
export const AT_RISK_HOURS = 2;

export type DispatchHistoryEntry = {
  from: JobStatus | null;
  to: JobStatus;
  actorName: string;
  note: string | null;
  at: string;
};

export type DispatchJob = {
  id: Id;
  ticket: string;
  status: JobStatus;
  technicianId: Id | null;
  serviceName: string;
  categoryId: Id;
  areaId: Id;
  areaName: string;
  addressLine: string;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  isUrgent: boolean;
  description: string | null;
  history: DispatchHistoryEntry[];
};

export type DispatchTechnician = {
  id: Id;
  name: string;
  status: TechnicianStatus;
  homeAreaId: Id;
  categoryIds: Id[];
  areaIds: Id[];
};

export type DispatchData = { jobs: DispatchJob[]; technicians: DispatchTechnician[] };

export type EligibleTechnician = { id: Id; name: string; isHomeArea: boolean; jobsThisWeek: number };

const UNASSIGNED: JobStatus[] = ["requested", "awaiting_assignment"];
const BUSY: JobStatus[] = ["assigned", "en_route", "arrived", "in_progress", "pending_change_approval"];
/**
 * Jobs that count toward a technician's weekly workload (BR-06 W input): Assigned or any later
 * status. Cancelled jobs do not count, and neither do jobs not yet assigned.
 */
const WORKLOAD: JobStatus[] = [...BUSY, "completed", "confirmed", "closed", "disputed", "warranty"];
const HOUR = 60 * 60 * 1000;

/** Builds the board's data from the sample data. */
export function getDispatchData(): DispatchData {
  const nameOf = (id: Id | null) => (id ? (mockUsers.find((u) => u.id === id)?.full_name ?? "Unknown user") : "System");

  const jobs = mockJobs.map((job): DispatchJob => {
    const tier = mockTiers.find((t) => t.id === job.service_tier_id);
    const service = mockServices.find((s) => s.id === tier?.service_id);
    const property = mockProperties.find((p) => p.id === job.property_id);
    const area = mockAreas.find((a) => a.id === property?.area_id);
    return {
      id: job.id,
      ticket: job.ticket,
      status: job.status,
      technicianId: job.technician_id,
      serviceName: service?.name ?? "Service",
      categoryId: service?.category_id ?? "",
      areaId: area?.id ?? "",
      areaName: area?.name ?? "Unknown barangay",
      addressLine: property?.address_line ?? "",
      scheduledDate: job.scheduled_date,
      slotStart: job.slot_start,
      slotEnd: job.slot_end,
      isUrgent: job.is_urgent,
      description: job.description,
      history: mockJobStatusHistory
        .filter((h) => h.job_id === job.id)
        .map((h) => ({ from: h.from_status, to: h.to_status, actorName: nameOf(h.actor_id), note: h.note, at: h.created_at })),
    };
  });

  const technicians = mockTechnicians.map(
    (tech): DispatchTechnician => ({
      id: tech.profile_id,
      name: nameOf(tech.profile_id),
      status: tech.status,
      homeAreaId: tech.home_area_id,
      categoryIds: mockTechnicianSkills.filter((s) => s.technician_id === tech.profile_id).map((s) => s.category_id),
      areaIds: mockTechnicianServiceAreas.filter((a) => a.technician_id === tech.profile_id).map((a) => a.area_id),
    }),
  );

  return { jobs, technicians };
}

/** When the slot starts. Slots are stored as Asia/Manila wall time (BR-09), which is UTC+8 all year. */
export function slotStartsAt(job: Pick<DispatchJob, "scheduledDate" | "slotStart">): Date {
  return new Date(`${job.scheduledDate}T${job.slotStart}:00+08:00`);
}

/** Which list the job belongs on, or null when it needs nothing from the Coordinator. */
export function laneOf(job: DispatchJob, now: Date): DispatchLane | null {
  if (job.status === "escalated") return "escalated";
  if (UNASSIGNED.includes(job.status)) return "unassigned";
  if (job.status === "assigned" && slotStartsAt(job).getTime() - now.getTime() <= AT_RISK_HOURS * HOUR) return "at_risk";
  return null;
}

/** Short reason shown on an at-risk card. */
export function atRiskReason(job: DispatchJob, now: Date): string {
  const minutes = Math.round((slotStartsAt(job).getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return "Slot has started and the technician is not on the way.";
  return `Starts in ${minutes < 60 ? `${minutes} min` : `${Math.round(minutes / 60)} h`} and the technician is not on the way.`;
}

/** Monday of the job's week, as YYYY-MM-DD (BR-06 weeks run Monday to Sunday). */
function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * Technicians the Coordinator may assign (REQ-COR-02): the BR-06 hard filters, so Active, skilled
 * in the service's category, serving the barangay, and free at the slot. The job's current
 * technician is left out, so this is also the reassignment list. Sorted with home-barangay
 * technicians first, then the lightest week; the full BR-06 score is FF-36.
 */
export function eligibleTechnicians(job: DispatchJob, data: DispatchData): EligibleTechnician[] {
  const week = weekStart(job.scheduledDate);
  return data.technicians
    .filter((tech) => tech.id !== job.technicianId)
    .filter((tech) => tech.status === "active")
    .filter((tech) => tech.categoryIds.includes(job.categoryId))
    .filter((tech) => tech.areaIds.includes(job.areaId))
    .filter(
      (tech) =>
        !data.jobs.some(
          (other) =>
            other.id !== job.id &&
            other.technicianId === tech.id &&
            BUSY.includes(other.status) &&
            other.scheduledDate === job.scheduledDate &&
            // Any overlap counts, not only the same start (REQ-BKG-05).
            other.slotStart < job.slotEnd &&
            job.slotStart < other.slotEnd,
        ),
    )
    .map((tech) => ({
      id: tech.id,
      name: tech.name,
      isHomeArea: tech.homeAreaId === job.areaId,
      jobsThisWeek: data.jobs.filter(
        (other) => other.technicianId === tech.id && WORKLOAD.includes(other.status) && weekStart(other.scheduledDate) === week,
      ).length,
    }))
    .sort((a, b) => Number(b.isHomeArea) - Number(a.isHomeArea) || a.jobsThisWeek - b.jobsThisWeek || a.name.localeCompare(b.name));
}

export type AssignResult = { ok: true; data: DispatchData; job: DispatchJob } | { ok: false; error: string };

/**
 * Assigns or reassigns a job (REQ-COR-02) and records it in the job's history. Returns new data
 * instead of changing the old, so the same check can run in a server action before saving.
 */
export function assignJob(
  data: DispatchData,
  jobId: Id,
  technicianId: Id,
  actor: { name: string },
  now: Date,
): AssignResult {
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job || !laneOf(job, now)) return { ok: false, error: "This job no longer needs a technician." };

  const technician = eligibleTechnicians(job, data).find((t) => t.id === technicianId);
  if (!technician) return { ok: false, error: "That technician can't take this job. Pick another." };

  const previous = data.technicians.find((t) => t.id === job.technicianId);
  const entry: DispatchHistoryEntry = {
    from: job.status,
    to: "assigned",
    actorName: actor.name,
    note: previous
      ? `Reassigned from ${previous.name} to ${technician.name} by the Coordinator.`
      : `Assigned to ${technician.name} by the Coordinator.`,
    at: now.toISOString(),
  };
  const updated: DispatchJob = { ...job, status: "assigned", technicianId, history: [...job.history, entry] };
  return { ok: true, job: updated, data: { ...data, jobs: data.jobs.map((j) => (j.id === jobId ? updated : j)) } };
}
