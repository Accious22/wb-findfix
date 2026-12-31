"use server";

import { getCustomerBooking } from "@/lib/customer-jobs";
import { checkReview, confirmBlocker, rateBlocker, type ReviewInput } from "@/lib/job-completion";
import { mockUserByRole } from "@/lib/mock-data";

export type CompletionResult = { status: "error"; message: string } | { status: "done"; stars: number | null };

const NOT_FOUND = "We could not find that booking.";

/** A Server Action can be called with any payload, so read the rating's fields defensively (SEC-05). */
function readReview(review: ReviewInput | null): ReviewInput | null {
  if (!review || typeof review !== "object") return null;
  return { stars: Number(review.stars), comment: String(review.comment ?? "") };
}

/**
 * Confirms finished work, with an optional rating, after checking the rules again on the server.
 * Saving the Confirmed status and the review needs the jobs and reviews tables (FF-24, FF-64);
 * until then this checks against sample data and saves nothing.
 */
export async function confirmCompletion(
  jobId: string,
  photosViewed: boolean,
  review: ReviewInput | null,
): Promise<CompletionResult> {
  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const job = getCustomerBooking(mockUserByRole.customer.id, String(jobId));
  if (!job) return { status: "error", message: NOT_FOUND };
  const blocker = confirmBlocker(job);
  if (blocker) return { status: "error", message: blocker };
  if (photosViewed !== true) return { status: "error", message: "Check the before and after photos first." };

  const input = readReview(review);
  if (!input) return { status: "done", stars: null };
  const checked = checkReview(input);
  if (!checked.ok) return { status: "error", message: checked.error };
  return { status: "done", stars: checked.stars };
}

/** Rates a job that is already confirmed, for example after the automatic confirmation (BR-07). */
export async function rateJob(jobId: string, review: ReviewInput): Promise<CompletionResult> {
  const job = getCustomerBooking(mockUserByRole.customer.id, String(jobId));
  if (!job) return { status: "error", message: NOT_FOUND };
  const blocker = rateBlocker(job);
  if (blocker) return { status: "error", message: blocker };
  const checked = checkReview(readReview(review) ?? { stars: 0, comment: "" });
  if (!checked.ok) return { status: "error", message: checked.error };
  return { status: "done", stars: checked.stars };
}
