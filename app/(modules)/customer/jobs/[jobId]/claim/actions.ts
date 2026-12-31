"use server";

import { getCustomerBooking } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { photosError } from "@/lib/photos";
import { claimBlocker, claimDescriptionError } from "@/lib/warranty";

export type ClaimField = "description" | "photos" | "form";
export type ClaimResult =
  | { status: "error"; field: ClaimField; message: string }
  | { status: "submitted"; description: string; photoCount: number };

/**
 * Files a warranty claim after checking the period and the input again on the server (SEC-05,
 * SEC-07). Saving the claim, its photos, and the notification needs the warranty_claims table and
 * a private bucket (FF-64, FF-65); until then this checks against sample data and saves nothing.
 */
export async function submitClaim(jobId: string, data: FormData): Promise<ClaimResult> {
  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const booking = getCustomerBooking(mockUserByRole.customer.id, String(jobId));
  if (!booking) return { status: "error", field: "form", message: "We could not find that booking." };
  const blocker = claimBlocker(booking);
  if (blocker) return { status: "error", field: "form", message: blocker };
  if (!(data instanceof FormData)) return { status: "error", field: "form", message: "Something went wrong. Please try again." };

  const description = String(data.get("description") ?? "").trim();
  const descriptionProblem = claimDescriptionError(description);
  if (descriptionProblem) return { status: "error", field: "description", message: descriptionProblem };

  const photos = data.getAll("photos");
  const photoProblem = await photosError(photos);
  if (photoProblem) return { status: "error", field: "photos", message: photoProblem };

  return { status: "submitted", description, photoCount: photos.length };
}
