import "server-only";
import { createClient } from "@/lib/supabase-server";
import type { DateOnly, Id, JobStatus, Peso } from "@/types";

/**
 * Server side of booking (FF-26; REQ-CUS-02, REQ-BKG-01, SEC-05). Calls the database functions
 * of migration 0006 as the signed-in user, which check everything again. The booking wizard
 * (FF-20) switches from lib/mock-data.ts to these when it moves to live data.
 */

export type BookingSlot = { start: string; end: string };

/** A failed lookup is reported, so an outage never looks like "no slots". */
export type SlotsResult = { ok: true; slots: BookingSlot[] } | { ok: false; message: string };

export type BookingInput = {
  tierId: Id;
  propertyId: Id;
  date: DateOnly;
  /** HH:MM, Asia/Manila time. */
  slotStart: string;
  description?: string | null;
};

export type BookingErrorCode =
  | "invalid_input"
  | "not_customer"
  | "property_not_found"
  | "area_inactive"
  | "tier_unavailable"
  | "invalid_slot"
  | "slot_unavailable"
  | "description_too_long"
  | "unknown";

export type BookingResult =
  | { ok: true; jobId: Id; ticket: string; price: Peso; status: JobStatus }
  | { ok: false; code: BookingErrorCode; message: string };

const MESSAGES: Record<BookingErrorCode, string> = {
  invalid_input: "Some booking details are missing or not valid.",
  not_customer: "Only a customer account can book.",
  property_not_found: "Pick one of your saved properties.",
  area_inactive: "This barangay is not served yet.",
  tier_unavailable: "This service option is not offered.",
  invalid_slot: "Pick a date and time from the list.",
  slot_unavailable: "That time was just taken. Please pick another slot.",
  description_too_long: "Keep the notes under 1000 characters.",
  unknown: "The booking could not be saved. Please try again.",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** YYYY-MM-DD that is a real calendar date (2027-02-30 is refused). */
function isDate(value: string): boolean {
  return DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

const fail = (code: BookingErrorCode): BookingResult => ({ ok: false, code, message: MESSAGES[code] });

/** Bookable slots for a barangay and Manila date. An invalid input has no slots. */
export async function getAvailableSlots(areaId: string, date: string): Promise<SlotsResult> {
  if (!UUID.test(areaId) || !isDate(date)) return { ok: true, slots: [] };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("available_slots", { p_area: areaId, p_date: date });
  if (error || !Array.isArray(data)) {
    console.error("available_slots failed", error?.code ?? "no data");
    return { ok: false, message: "Available times could not be loaded. Please try again." };
  }
  const slots = data.map((row: { slot_start: string; slot_end: string }) => ({
    start: row.slot_start.slice(0, 5),
    end: row.slot_end.slice(0, 5),
  }));
  return { ok: true, slots };
}

/** Books a job for the signed-in customer. Never trusts price or ticket from the browser. */
export async function createBooking(input: unknown): Promise<BookingResult> {
  if (!input || typeof input !== "object") return fail("invalid_input");
  const { tierId, propertyId, date, slotStart, description } = input as Record<string, unknown>;
  if (
    typeof tierId !== "string" || !UUID.test(tierId)
    || typeof propertyId !== "string" || !UUID.test(propertyId)
    || typeof date !== "string" || !isDate(date)
    || typeof slotStart !== "string" || !TIME.test(slotStart)
    || (description != null && typeof description !== "string")
  ) {
    return fail("invalid_input");
  }
  if (typeof description === "string" && description.trim().length > 1000) return fail("description_too_long");

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("create_booking", {
      p_tier: tierId,
      p_property: propertyId,
      p_date: date,
      p_slot_start: slotStart,
      p_description: description ?? null,
    })
    .single<{ job_id: string; ticket: string; price_snapshot: number | string; status: JobStatus }>();

  if (error) {
    const code = (Object.keys(MESSAGES) as BookingErrorCode[]).find((c) => c === error.message);
    return fail(code ?? "unknown");
  }
  return { ok: true, jobId: data.job_id, ticket: data.ticket, price: Number(data.price_snapshot), status: data.status };
}
