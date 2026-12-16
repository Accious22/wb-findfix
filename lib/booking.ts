/**
 * Booking rules for the wizard (FF-20; REQ-CUS-02, REQ-CUS-03, REQ-BKG-01).
 * Runs in the browser to show choices and again in the server action before confirming.
 * Reads lib/mock-data.ts until the jobs and availability tables land (FF-24); keep the shapes.
 */

import {
  mockAreas,
  mockJobs,
  mockProperties,
  mockServices,
  mockTechnicianServiceAreas,
  mockTechnicianSkills,
  mockTechnicians,
  mockTiers,
} from "@/lib/mock-data";
import type { Id, JobStatus, ServiceTier } from "@/types";

/** Two-hour slots offered each day, HH:MM in Asia/Manila time (BR-09). */
export const BOOKING_SLOTS = [
  { start: "08:00", end: "10:00" },
  { start: "10:00", end: "12:00" },
  { start: "13:00", end: "15:00" },
  { start: "15:00", end: "17:00" },
] as const;

export type SlotStart = (typeof BOOKING_SLOTS)[number]["start"];

/** How many days ahead a customer can book, starting tomorrow. */
export const BOOKING_DAYS_AHEAD = 14;

const BUSY_STATUSES: JobStatus[] = ["assigned", "en_route", "arrived", "in_progress", "pending_change_approval"];
const MANILA = "Asia/Manila";

/** Today's date in Asia/Manila as YYYY-MM-DD. */
export function manilaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: MANILA, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Bookable dates, tomorrow through BOOKING_DAYS_AHEAD days out. */
export function bookableDates(now: Date = new Date()): string[] {
  const today = manilaToday(now);
  return Array.from({ length: BOOKING_DAYS_AHEAD }, (_, i) => addDays(today, i + 1));
}

/**
 * Technicians who could take this job at this slot (REQ-BKG-01, BR-06 hard filters): Active,
 * skilled in the service's category, serving the barangay, and not booked in an overlapping slot.
 */
export function availableTechnicians(
  serviceId: Id,
  areaId: Id,
  date: string,
  slotStart: string,
  /** A job being rescheduled, so it does not block its own technician. */
  ignoreJobId?: Id,
): Id[] {
  const categoryId = mockServices.find((s) => s.id === serviceId)?.category_id;
  const slot = BOOKING_SLOTS.find((s) => s.start === slotStart);
  if (!categoryId || !slot) return [];
  return mockTechnicians
    .filter((tech) => tech.status === "active")
    .filter((tech) => mockTechnicianSkills.some((s) => s.technician_id === tech.profile_id && s.category_id === categoryId))
    .filter((tech) => mockTechnicianServiceAreas.some((a) => a.technician_id === tech.profile_id && a.area_id === areaId))
    .filter(
      (tech) =>
        !mockJobs.some(
          (job) =>
            job.id !== ignoreJobId &&
            job.technician_id === tech.profile_id &&
            BUSY_STATUSES.includes(job.status) &&
            job.scheduled_date === date &&
            // Any overlap counts, not only the same start (REQ-BKG-05): a 09:00-11:00 job blocks 08:00 and 10:00.
            job.slot_start < slot.end &&
            job.slot_end > slot.start,
        ),
    )
    .map((tech) => tech.profile_id);
}

export function isSlotAvailable(serviceId: Id, areaId: Id, date: string, slotStart: string): boolean {
  return availableTechnicians(serviceId, areaId, date, slotStart).length > 0;
}

/** True if any slot in the booking window has a technician, so the customer is not left at an empty step. */
export function hasAnyAvailability(serviceId: Id, areaId: Id, dates: string[]): boolean {
  return dates.some((date) => BOOKING_SLOTS.some((slot) => isSlotAvailable(serviceId, areaId, date, slot.start)));
}

export type BookingRequest = {
  serviceId: string;
  tierId: string;
  /** A saved property, or "new" with an address line and barangay. */
  propertyId: string;
  addressLine: string;
  areaId: string;
  date: string;
  slotStart: string;
  notes: string;
};

export type BookingField = "tier" | "address" | "slot" | "notes";

/** Checks a booking for a customer. Returns field errors, or the resolved tier and area when valid. */
export function checkBooking(
  customerId: Id,
  request: BookingRequest,
  now: Date = new Date(),
): { ok: false; errors: Partial<Record<BookingField, string>> } | { ok: true; tier: ServiceTier; areaId: Id } {
  const errors: Partial<Record<BookingField, string>> = {};

  const tier = mockTiers.find((t) => t.id === request.tierId && t.service_id === request.serviceId);
  const service = mockServices.find((s) => s.id === request.serviceId && s.is_active);
  if (!tier || !service) errors.tier = "Choose a service and one of its price options.";

  let areaId = "";
  if (request.propertyId === "new") {
    if (request.addressLine.trim().length < 5) errors.address = "Enter your street address.";
    else if (request.addressLine.length > 200) errors.address = "Keep the address under 200 characters.";
    else if (!mockAreas.some((a) => a.id === request.areaId && a.is_active)) errors.address = "Choose your barangay.";
    else areaId = request.areaId;
  } else {
    const property = mockProperties.find((p) => p.id === request.propertyId && p.customer_id === customerId);
    if (!property) errors.address = "Choose one of your addresses.";
    else if (!mockAreas.some((a) => a.id === property.area_id && a.is_active)) {
      errors.address = "We don't serve that address's barangay yet. Please choose another address.";
    } else areaId = property.area_id;
  }

  if (request.notes.length > 500) errors.notes = "Keep notes under 500 characters.";

  if (!errors.tier && !errors.address) {
    const validSlot = BOOKING_SLOTS.some((slot) => slot.start === request.slotStart);
    if (!bookableDates(now).includes(request.date) || !validSlot) {
      errors.slot = "Pick a date and time from the list.";
    } else if (!isSlotAvailable(request.serviceId, areaId, request.date, request.slotStart)) {
      errors.slot = "That time was just taken. Please pick another slot.";
    }
  }

  if (Object.keys(errors).length > 0 || !tier) return { ok: false, errors };
  return { ok: true, tier, areaId };
}
