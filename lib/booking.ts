/**
 * Booking rules for the wizard (FF-20; REQ-CUS-02, REQ-CUS-03, REQ-BKG-01).
 * Shared by the wizard (browser) and the server action. The slot grid and date window match
 * booking_slots() and create_booking() in migration 0006, which has the final say (FF-23).
 */

import type { TierLevel } from "@/types";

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

/** Display names of the tier levels (BR-03). */
export const TIER_LABEL: Record<TierLevel, string> = { basic: "Basic", standard: "Standard", complex: "Complex" };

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
