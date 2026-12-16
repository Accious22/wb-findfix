"use server";

import {
  cancelOutcome,
  changePolicy,
  currentCustomerId,
  findCustomerJob,
  rescheduleOutcome,
  rescheduleSlots,
  type JobChangeOutcome,
} from "@/lib/job-changes";
import type { Peso } from "@/types";

export type JobChangeResult =
  | { status: "error"; message: string }
  /** The fee changed since the screen loaded (for example the 24-hour mark passed). Show it and ask again. */
  | { status: "fee_changed"; fee: Peso; message: string }
  | { status: "done"; outcome: JobChangeOutcome };

const MAX_REASON = 300;

/**
 * Cancels the customer's booking after checking the rules again on the server (SEC-05, BR-04).
 * Saving the status, the fee payment, and the notifications needs the tables from FF-24 and the
 * rules from FF-47; until then this returns the outcome against sample data and saves nothing.
 */
export async function cancelBooking(jobId: string, reason: string, shownFee: number): Promise<JobChangeResult> {
  const customerId = currentCustomerId();
  const job = findCustomerJob(customerId, String(jobId));
  if (!job) return { status: "error", message: "We could not find that booking." };
  const cleanReason = String(reason ?? "").trim();
  if (cleanReason.length > MAX_REASON) return { status: "error", message: `Keep the reason under ${MAX_REASON} characters.` };

  const policy = changePolicy(job);
  if (!policy.allowed) return { status: "error", message: policy.reason };
  if (policy.fee !== Number(shownFee)) {
    return { status: "fee_changed", fee: policy.fee, message: "The fee changed since you opened this page. Check it and confirm again." };
  }
  return { status: "done", outcome: cancelOutcome(job, customerId, cleanReason, policy.fee) };
}

/** Moves the booking to another valid slot, with the same server checks as cancelBooking. */
export async function rescheduleBooking(jobId: string, date: string, slotStart: string, shownFee: number): Promise<JobChangeResult> {
  const customerId = currentCustomerId();
  const job = findCustomerJob(customerId, String(jobId));
  if (!job) return { status: "error", message: "We could not find that booking." };

  const policy = changePolicy(job);
  if (!policy.allowed) return { status: "error", message: policy.reason };
  // Only a slot from the valid list is accepted, never a date and time typed by the browser.
  const slot = rescheduleSlots(job).find((s) => s.date === String(date) && s.slotStart === String(slotStart));
  if (!slot) return { status: "error", message: "That time is no longer available. Please pick another slot." };
  if (policy.fee !== Number(shownFee)) {
    return { status: "fee_changed", fee: policy.fee, message: "The fee changed since you opened this page. Check it and confirm again." };
  }
  return { status: "done", outcome: rescheduleOutcome(job, customerId, slot, policy.fee) };
}
