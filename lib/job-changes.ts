/**
 * Customer cancel and reschedule rules (FF-41; REQ-CUS-07, BR-04, SRS v1.1 Section 5 lifecycle).
 * Runs on the screen to show the fee before the customer confirms, and again in the server action.
 * Reads lib/mock-data.ts until the jobs, payments, and notifications tables land (FF-24); the
 * backend enforcement (fee payment, strikes, re-matching) is FF-47. Keep the shapes.
 */

import { availableTechnicians, BOOKING_SLOTS, bookableDates } from "@/lib/booking";
import { mockAppSettings, mockJobs, mockProperties, mockTiers, mockUserByRole } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";
import type { Id, Job, JobStatus, JobStatusHistory, Notification, Peso, Timestamp } from "@/types";

/** Statuses a customer can cancel or reschedule from (Section 5 state diagram: before work starts). */
export const CHANGEABLE_STATUSES: readonly JobStatus[] = ["requested", "awaiting_assignment", "escalated", "assigned"];

const slotDateFormat = new Intl.DateTimeFormat("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

/** A YYYY-MM-DD slot date as "Dec 15, 2026", the same on the server and in any browser time zone. */
export function formatSlotDate(date: string): string {
  return slotDateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** BR-04: free at least this many hours before the slot starts. */
export const FREE_CHANGE_HOURS = 24;

const HOUR_MS = 60 * 60 * 1000;

export type FeeReason = "free" | "late" | "waived_unassigned";

export type ChangePolicy =
  | { allowed: false; reason: string }
  | {
      allowed: true;
      /** Hours from now until the booked slot starts. */
      hoursUntilSlot: number;
      fee: Peso;
      feeReason: FeeReason;
    };

/** When the booked slot starts, as a UTC instant. Slots are Asia/Manila time, UTC+8 (BR-09). */
export function slotStartsAt(date: string, slotStart: string): number {
  return Date.parse(`${date}T${slotStart}:00+08:00`);
}

/**
 * Whether the customer may cancel or reschedule this job now, and the fee (BR-04). The same fee
 * applies to a cancellation and to a reschedule. It is waived when no technician is assigned yet.
 */
export function changePolicy(job: Job, now: Date = new Date()): ChangePolicy {
  if (job.status === "cancelled") return { allowed: false, reason: "This booking is already cancelled." };
  if (!CHANGEABLE_STATUSES.includes(job.status)) {
    return {
      allowed: false,
      reason: "Work on this booking has started, so it can no longer be cancelled or rescheduled here. Contact support for help.",
    };
  }
  const hoursUntilSlot = (slotStartsAt(job.scheduled_date, job.slot_start) - now.getTime()) / HOUR_MS;
  if (hoursUntilSlot <= 0) {
    return { allowed: false, reason: "The booked time has already started. Contact support for help." };
  }
  if (hoursUntilSlot >= FREE_CHANGE_HOURS) return { allowed: true, hoursUntilSlot, fee: 0, feeReason: "free" };
  if (!job.technician_id) return { allowed: true, hoursUntilSlot, fee: 0, feeReason: "waived_unassigned" };
  return { allowed: true, hoursUntilSlot, fee: mockAppSettings.cancellation_fee, feeReason: "late" };
}

/** One sentence on the fee, shown before the customer confirms. */
export function feeMessage(policy: Extract<ChangePolicy, { allowed: true }>, action: "cancel" | "reschedule"): string {
  const verb = action === "cancel" ? "Cancelling" : "Rescheduling";
  if (policy.feeReason === "free") return `${verb} is free because your booking is more than ${FREE_CHANGE_HOURS} hours away.`;
  if (policy.feeReason === "waived_unassigned") {
    return `Your booking is less than ${FREE_CHANGE_HOURS} hours away, but no technician is assigned yet, so the fee is waived.`;
  }
  return `Your booking is less than ${FREE_CHANGE_HOURS} hours away, so a cancellation fee applies. It pays the technician for the reserved trip.`;
}

function areaOf(job: Job): Id | null {
  return mockProperties.find((p) => p.id === job.property_id)?.area_id ?? null;
}

function serviceOf(job: Job): Id | null {
  return mockTiers.find((t) => t.id === job.service_tier_id)?.service_id ?? null;
}

export type RescheduleSlot = { date: string; slotStart: string; slotEnd: string; keepsTechnician: boolean };

/**
 * Slots the job can move to: inside the booking window, not its current slot, and with at least
 * one technician free who has the skill and serves the barangay. keepsTechnician says whether the
 * assigned technician is free then (Section 5: the job stays Assigned).
 */
export function rescheduleSlots(job: Job, now: Date = new Date()): RescheduleSlot[] {
  const serviceId = serviceOf(job);
  const areaId = areaOf(job);
  if (!serviceId || !areaId) return [];
  return bookableDates(now).flatMap((date) =>
    BOOKING_SLOTS.filter((slot) => !(date === job.scheduled_date && slot.start === job.slot_start)).flatMap((slot) => {
      const free = availableTechnicians(serviceId, areaId, date, slot.start, job.id);
      if (free.length === 0) return [];
      return [
        {
          date,
          slotStart: slot.start,
          slotEnd: slot.end,
          keepsTechnician: job.technician_id !== null && free.includes(job.technician_id),
        },
      ];
    }),
  );
}

export type JobChangeOutcome = {
  status: JobStatus;
  technicianId: Id | null;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  fee: Peso;
  history: JobStatusHistory;
  notifications: Notification[];
};

function notification(job: Job, recipientId: Id, title: string, body: string, at: Timestamp): Notification {
  return {
    id: `ntf-${job.id}-${recipientId}-${at}`,
    recipient_id: recipientId,
    job_id: job.id,
    type: "status_changed",
    title,
    body,
    read_at: null,
    created_at: at,
  };
}

function feeNote(fee: Peso): string {
  return fee > 0 ? ` A cancellation fee of ${formatCurrency(fee)} applies (BR-04).` : "";
}

/** The job after a customer cancellation: new status, its history entry, and who is notified. */
export function cancelOutcome(job: Job, customerId: Id, reason: string, fee: Peso, now: Date = new Date()): JobChangeOutcome {
  const at = now.toISOString();
  const note = `Cancelled by the customer${reason ? `: ${reason.replace(/\.+$/, "")}.` : "."}${feeNote(fee)}`;
  const notifications = [
    notification(job, customerId, `Booking ${job.ticket} cancelled`, `Your booking is cancelled.${feeNote(fee)}`, at),
  ];
  if (job.technician_id) {
    notifications.push(
      notification(job, job.technician_id, `Job ${job.ticket} cancelled`, "The customer cancelled this job. It is removed from your schedule.", at),
    );
  }
  return {
    status: "cancelled",
    technicianId: job.technician_id,
    scheduledDate: job.scheduled_date,
    slotStart: job.slot_start,
    slotEnd: job.slot_end,
    fee,
    history: { job_id: job.id, from_status: job.status, to_status: "cancelled", actor_id: customerId, note, created_at: at },
    notifications,
  };
}

/**
 * The job after a reschedule (Section 5): it keeps its technician if that technician is free at
 * the new slot and stays Assigned; otherwise it returns to Awaiting Assignment and matching runs again.
 */
export function rescheduleOutcome(job: Job, customerId: Id, slot: RescheduleSlot, fee: Peso, now: Date = new Date()): JobChangeOutcome {
  const at = now.toISOString();
  const when = `${formatSlotDate(slot.date)}, ${slot.slotStart}–${slot.slotEnd}`;
  const keeps = slot.keepsTechnician;
  const status: JobStatus = keeps ? "assigned" : job.status === "requested" ? "requested" : "awaiting_assignment";
  const reason = keeps
    ? "The same technician is free at the new time."
    : job.technician_id
      ? "The technician is not free at the new time, so a new one is being matched."
      : "Matching runs for the new time.";
  const notifications = [
    notification(job, customerId, `Booking ${job.ticket} rescheduled`, `Your booking moved to ${when}. ${reason}${feeNote(fee)}`, at),
  ];
  if (job.technician_id) {
    notifications.push(
      notification(
        job,
        job.technician_id,
        keeps ? `Job ${job.ticket} rescheduled` : `Job ${job.ticket} reassigned`,
        keeps ? `The customer moved this job to ${when}.` : "The customer moved this job to a time you are not free. It is removed from your schedule.",
        at,
      ),
    );
  }
  return {
    status,
    technicianId: keeps ? job.technician_id : null,
    scheduledDate: slot.date,
    slotStart: slot.slotStart,
    slotEnd: slot.slotEnd,
    fee,
    history: {
      job_id: job.id,
      from_status: job.status,
      to_status: status,
      actor_id: customerId,
      note: `Rescheduled by the customer from ${formatSlotDate(job.scheduled_date)}, ${job.slot_start}–${job.slot_end} to ${when}. ${reason}${feeNote(fee)}`,
      created_at: at,
    },
    notifications,
  };
}

/** The customer's own job, or null (the same rule RLS enforces). */
export function findCustomerJob(customerId: Id, jobId: Id): Job | null {
  return mockJobs.find((j) => j.id === jobId && j.customer_id === customerId) ?? null;
}

/** The sample customer until FF-13 wires the session into pages. */
export function currentCustomerId(): Id {
  return mockUserByRole.customer.id;
}
