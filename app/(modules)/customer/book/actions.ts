"use server";

import { checkBooking, type BookingField, type BookingRequest } from "@/lib/booking";
import { mockUserByRole } from "@/lib/mock-data";

export type ConfirmResult =
  | { status: "invalid"; errors: Partial<Record<BookingField, string>> }
  | { status: "confirmed"; price: number; isUrgent: boolean };

/**
 * Checks the booking again on the server (SEC-05) and confirms the locked price (REQ-CUS-03).
 * Saving the job and creating its ticket (REQ-CUS-04) needs the jobs table from FF-24; until
 * then this confirms against sample data and saves nothing.
 */
export async function confirmBooking(request: BookingRequest): Promise<ConfirmResult> {
  // A Server Action can be called with any payload, so check the shape before reading fields (SEC-05).
  if (!request || typeof request !== "object") {
    return { status: "invalid", errors: { tier: "Something went wrong. Please start your booking again." } };
  }
  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const customer = mockUserByRole.customer;
  const result = checkBooking(customer.id, {
    serviceId: String(request.serviceId ?? ""),
    tierId: String(request.tierId ?? ""),
    propertyId: String(request.propertyId ?? ""),
    addressLine: String(request.addressLine ?? ""),
    areaId: String(request.areaId ?? ""),
    date: String(request.date ?? ""),
    slotStart: String(request.slotStart ?? ""),
    notes: String(request.notes ?? ""),
    safetyFlag: request.safetyFlag === true,
  });
  if (!result.ok) return { status: "invalid", errors: result.errors };
  // The price comes from the tier on the server, never from the browser.
  // Until ai_assessments lands (FF-67) the safety flag comes from the browser. A wrong value can only
  // raise the job's priority; it cannot change the price.
  return { status: "confirmed", price: result.tier.price, isUrgent: request.safetyFlag === true };
}
