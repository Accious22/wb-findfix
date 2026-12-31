/**
 * Customer job tracker (FF-40, REQ-CUS-05, REQ-BKG-07). Builds the tracker view of one job:
 * progress steps, the status timeline with time and actor, the technician, the schedule, and the
 * arrival window from the booked slot.
 *
 * It reads lib/mock-data.ts through lib/customer-jobs.ts until the jobs tables (FF-24), status
 * transitions (FF-45), and realtime (FF-46) land. Like every customer read helper it takes the
 * customer's ID and returns null for a job that is not theirs, the same rule RLS enforces.
 *
 * The result is plain JSON so the tracker data route can send it to the browser.
 */

import { getCustomerBooking } from "@/lib/customer-jobs";
import { mockUsers } from "@/lib/mock-data";
import { ROLE_LABEL } from "@/lib/navigation";
import type { Id, JobStatus, JobStatusHistory, Timestamp } from "@/types";

/** The main path a job takes, in order (SRS Section 5). Side statuses map onto one of these. */
export const TRACKER_STEPS = [
  { key: "requested", label: "Requested" },
  { key: "assigned", label: "Technician assigned" },
  { key: "en_route", label: "On the way" },
  { key: "arrived", label: "Arrived" },
  { key: "in_progress", label: "Work in progress" },
  { key: "completed", label: "Completed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "closed", label: "Closed" },
] as const satisfies readonly { key: JobStatus; label: string }[];

/** Index into TRACKER_STEPS for each status. Cancelled has no step; it keeps the last one reached. */
const STEP_INDEX: Record<Exclude<JobStatus, "cancelled">, number> = {
  requested: 0,
  awaiting_assignment: 0,
  escalated: 0,
  assigned: 1,
  en_route: 2,
  arrived: 3,
  in_progress: 4,
  pending_change_approval: 4,
  completed: 5,
  disputed: 5,
  confirmed: 6,
  closed: 7,
  warranty: 7,
};

/** Statuses after which the job no longer moves, so the tracker stops listening for updates. */
const SETTLED_STATUSES: readonly JobStatus[] = ["closed", "cancelled"];

export type TrackerStepState = "done" | "current" | "upcoming";

export type TrackerStep = {
  key: JobStatus;
  label: string;
  state: TrackerStepState;
  /** When the job last reached this step, or null if it has not. */
  at: Timestamp | null;
};

export type TimelineEntry = {
  id: string;
  status: JobStatus;
  fromStatus: JobStatus | null;
  at: Timestamp;
  actorName: string;
  /** "Customer", "Technician", "Coordinator", "Admin", or "System" for automatic steps. */
  actorRole: string;
  note: string | null;
};

/**
 * The technician's arrival window from the booked slot (REQ-BKG-07).
 * - pending: no technician yet; the window applies once one is assigned.
 * - expected: assigned or on the way; arrives within the slot.
 * - arrived: the technician is on site or the visit is over.
 * - none: the job was cancelled.
 */
export type ArrivalWindow = {
  state: "pending" | "expected" | "arrived" | "none";
  date: string;
  start: string;
  end: string;
  arrivedAt: Timestamp | null;
};

export type JobTracker = {
  jobId: Id;
  ticket: string;
  serviceName: string;
  status: JobStatus;
  technicianName: string | null;
  schedule: { date: string; slotStart: string; slotEnd: string };
  address: string;
  arrival: ArrivalWindow;
  steps: TrackerStep[];
  /** Newest first. */
  timeline: TimelineEntry[];
  /** False once the job is closed or cancelled. */
  live: boolean;
};

/** The tracker for one of the customer's jobs, or null if the job is not theirs. */
export function getCustomerJobTracker(customerId: Id, jobId: Id): JobTracker | null {
  const booking = getCustomerBooking(customerId, jobId);
  if (!booking) return null;

  const history: JobStatusHistory[] = [...booking.history, ...(simulatedHistory.get(jobId) ?? [])];
  const status = history.at(-1)?.to_status ?? booking.status;
  const technicianId = simulatedTechnician.get(jobId) ?? booking.technician_id;
  const technicianName = technicianId ? (userById(technicianId)?.full_name ?? "Technician") : null;

  return {
    jobId: booking.id,
    ticket: booking.ticket,
    serviceName: booking.serviceName,
    status,
    technicianName,
    schedule: { date: booking.scheduled_date, slotStart: booking.slot_start, slotEnd: booking.slot_end },
    address: `${booking.address}, ${booking.areaName}`,
    arrival: arrivalWindow(status, history, booking.scheduled_date, booking.slot_start, booking.slot_end),
    steps: trackerSteps(status, history),
    timeline: history
      .map((entry, index) => toTimelineEntry(entry, index))
      .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)),
    live: !SETTLED_STATUSES.includes(status),
  };
}

function userById(id: Id) {
  return mockUsers.find((u) => u.id === id);
}

function toTimelineEntry(entry: JobStatusHistory, index: number): TimelineEntry {
  const actor = entry.actor_id ? userById(entry.actor_id) : undefined;
  return {
    id: `${entry.job_id}-${String(index).padStart(4, "0")}`,
    status: entry.to_status,
    fromStatus: entry.from_status,
    at: entry.created_at,
    actorName: entry.actor_id ? (actor?.full_name ?? "FindFIX staff") : "FindFIX",
    actorRole: actor ? ROLE_LABEL[actor.role] : "System",
    note: entry.note,
  };
}

function stepIndexFor(status: JobStatus, history: JobStatusHistory[]): number {
  if (status !== "cancelled") return STEP_INDEX[status];
  // A cancelled job keeps the step it had reached before it was cancelled.
  const before = history.findLast((entry) => entry.to_status !== "cancelled");
  return before && before.to_status !== "cancelled" ? STEP_INDEX[before.to_status] : 0;
}

function trackerSteps(status: JobStatus, history: JobStatusHistory[]): TrackerStep[] {
  const current = stepIndexFor(status, history);
  const settled = status === "closed" || status === "warranty";
  return TRACKER_STEPS.map((step, index) => {
    const state: TrackerStepState =
      index < current || (index === current && settled) ? "done" : index === current ? "current" : "upcoming";
    // A re-dispatched job can have reached a step before; only steps up to the current one show a time.
    const reached = state === "upcoming" ? undefined : history.findLast((e) => e.to_status === step.key);
    return { key: step.key, label: step.label, state, at: reached?.created_at ?? null };
  });
}

function arrivalWindow(
  status: JobStatus,
  history: JobStatusHistory[],
  date: string,
  start: string,
  end: string,
): ArrivalWindow {
  const base = { date, start, end, arrivedAt: null };
  if (status === "cancelled") return { ...base, state: "none" };
  const index = STEP_INDEX[status];
  if (index === 0) return { ...base, state: "pending" };
  if (index < STEP_INDEX.arrived) return { ...base, state: "expected" };
  const arrived = history.findLast((e) => e.to_status === "arrived");
  return { ...base, state: "arrived", arrivedAt: arrived?.created_at ?? null };
}

// ------------------------------------------------------------------ Development-only simulation
//
// Sample data never changes on its own, so reviewers could not see a live update. In development
// the tracker can append the next lifecycle step to a job in server memory. The tracker data route
// refuses it in production, and the memory resets when the server restarts. Remove this block when
// FF-45 writes real transitions.

const simulatedHistory = new Map<Id, JobStatusHistory[]>();
const simulatedTechnician = new Map<Id, Id>();

const NEXT_STEP: Partial<Record<JobStatus, { to: JobStatus; actor: "system" | "technician" | "customer" | "coordinator"; note?: string }>> = {
  requested: { to: "awaiting_assignment", actor: "system" },
  awaiting_assignment: { to: "assigned", actor: "technician" },
  escalated: { to: "assigned", actor: "coordinator", note: "Assigned by the coordinator." },
  assigned: { to: "en_route", actor: "technician" },
  en_route: { to: "arrived", actor: "technician" },
  arrived: { to: "in_progress", actor: "technician" },
  in_progress: { to: "completed", actor: "technician", note: "Before and after photos uploaded." },
  completed: { to: "confirmed", actor: "customer" },
  confirmed: { to: "closed", actor: "coordinator", note: "Payment verified." },
};

/** Development only: moves one of the customer's jobs to its next main-path status. */
export function simulateNextStatus(customerId: Id, jobId: Id): JobTracker | null {
  const tracker = getCustomerJobTracker(customerId, jobId);
  if (!tracker) return null;
  const next = NEXT_STEP[tracker.status];
  if (!next) return tracker;

  const booking = getCustomerBooking(customerId, jobId)!;
  let technicianId = simulatedTechnician.get(jobId) ?? booking.technician_id;
  if (!technicianId && next.to === "assigned") {
    technicianId = mockUsers.find((u) => u.role === "technician")!.id;
    simulatedTechnician.set(jobId, technicianId);
  }
  const actorId =
    next.actor === "system"
      ? null
      : next.actor === "technician"
        ? technicianId
        : next.actor === "customer"
          ? customerId
          : mockUsers.find((u) => u.role === "coordinator")!.id;

  const entries = simulatedHistory.get(jobId) ?? [];
  entries.push({
    job_id: jobId,
    from_status: tracker.status,
    to_status: next.to,
    actor_id: actorId,
    note: next.note ?? null,
    created_at: new Date().toISOString(),
  });
  simulatedHistory.set(jobId, entries);
  return getCustomerJobTracker(customerId, jobId);
}
