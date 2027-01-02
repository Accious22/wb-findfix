"use server";

import { revalidatePath } from "next/cache";
import { bookableDates, type BookingField, type BookingRequest } from "@/lib/booking";
import { createBooking, getAvailableSlots, type BookingErrorCode } from "@/lib/booking-server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";

/**
 * Booking wizard actions (FF-20, FF-23; REQ-CUS-02, REQ-CUS-03, REQ-CUS-04, REQ-BKG-01, SEC-05).
 * The database functions from FF-26 decide availability, price, and ticket; the browser only
 * chooses. The signed-in customer comes from the session, never from the request.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AvailabilityResult =
  | { ok: true; byDate: Record<string, string[]> }
  | { ok: false; message: string };

/** Open slot starts for each bookable date in a barangay. Slot times only (ETH-02). */
export async function loadAvailability(areaId: unknown): Promise<AvailabilityResult> {
  const user = await getCurrentUser();
  if (user?.role !== "customer") return { ok: false, message: "Sign in with a customer account to book." };
  if (typeof areaId !== "string" || !UUID.test(areaId)) return { ok: false, message: "Choose your barangay first." };
  const dates = bookableDates();
  const results = await Promise.all(dates.map((date) => getAvailableSlots(areaId, date)));
  const byDate: Record<string, string[]> = {};
  for (const [i, result] of results.entries()) {
    if (!result.ok) return { ok: false, message: result.message };
    byDate[dates[i]] = result.slots.map((slot) => slot.start);
  }
  return { ok: true, byDate };
}

export type ConfirmResult =
  | { status: "invalid"; errors: Partial<Record<BookingField, string>> }
  | { status: "confirmed"; jobId: string; ticket: string; price: number };

const FIELD_FOR: Partial<Record<BookingErrorCode, BookingField>> = {
  tier_unavailable: "tier",
  property_not_found: "address",
  area_inactive: "address",
  invalid_slot: "slot",
  slot_unavailable: "slot",
  description_too_long: "notes",
};

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** A saved address's label: at most 60 characters, cut at a word and never inside a character. */
function shortLabel(address: string): string {
  const chars = Array.from(address);
  if (chars.length <= 60) return address;
  const cut = chars.slice(0, 60).join("");
  const space = cut.lastIndexOf(" ");
  return (space > 20 ? cut.slice(0, space) : cut).trimEnd();
}

/**
 * Books the job. A new address is saved to the customer's properties first (REQ-CUS-11), and
 * removed again if the booking fails, so a failed booking leaves nothing behind.
 */
export async function confirmBooking(request: BookingRequest): Promise<ConfirmResult> {
  const invalid = (field: BookingField, message: string): ConfirmResult => ({ status: "invalid", errors: { [field]: message } });
  // A Server Action can be called with any payload, so check the shape before reading fields (SEC-05).
  if (!request || typeof request !== "object") return invalid("tier", "Something went wrong. Please start your booking again.");
  const user = await getCurrentUser();
  if (user?.role !== "customer") return invalid("tier", "Sign in with a customer account to book.");

  const notes = text(request.notes).trim();
  if (notes.length > 500) return invalid("notes", "Keep notes under 500 characters.");

  const supabase = await createClient();
  let propertyId = text(request.propertyId);
  let createdProperty: string | null = null;
  if (propertyId === "new") {
    const addressLine = text(request.addressLine).trim().replace(/\s+/g, " ");
    const areaId = text(request.areaId);
    if (addressLine.length < 5) return invalid("address", "Enter your street address.");
    if (addressLine.length > 200) return invalid("address", "Keep the address under 200 characters.");
    if (!UUID.test(areaId)) return invalid("address", "Choose your barangay.");
    const { data, error } = await supabase
      .from("properties")
      .insert({ customer_id: user.id, label: shortLabel(addressLine), address_line: addressLine, area_id: areaId })
      .select("id")
      .single();
    if (error?.code === "42501") {
      // The insert policy (0003) refuses a barangay that is not active.
      return invalid("address", "We don't serve that barangay yet. Please choose another.");
    }
    if (error || !data) {
      console.error("new property insert failed", error?.code ?? "no data");
      return invalid("address", "Your address could not be saved. Please try again.");
    }
    propertyId = createdProperty = data.id;
  }

  const result = await createBooking({
    tierId: text(request.tierId),
    propertyId,
    date: text(request.date),
    slotStart: text(request.slotStart),
    description: notes || null,
  });

  if (!result.ok) {
    if (createdProperty) {
      const { error } = await supabase.from("properties").delete().eq("id", createdProperty);
      if (error) console.error("new property cleanup failed", error.code);
    }
    return invalid(FIELD_FOR[result.code] ?? "tier", result.message);
  }

  revalidatePath("/customer", "layout");
  // The price and ticket come from the database, never from the browser (REQ-CUS-03).
  return { status: "confirmed", jobId: result.jobId, ticket: result.ticket, price: result.price };
}
