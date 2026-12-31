/**
 * Warranty period and claims for the customer (FF-59; REQ-CUS-10, REQ-WAR-01, BR-03).
 * Runs on the screens and again in the server action. Reads lib/mock-data.ts until the
 * warranty_claims table (FF-64) and the period logic (FF-65) land; keep the shapes.
 */

import type { BadgeTone } from "@/components/ui";
import type { CustomerBookingDetail } from "@/lib/customer-jobs";
import { mockJobs, mockWarrantyClaims } from "@/lib/mock-data";
import type { ClaimStatus, Id, JobStatus, Timestamp, WarrantyClaim } from "@/types";

export const MIN_CLAIM_DESCRIPTION = 10;
export const MAX_CLAIM_DESCRIPTION = 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Work the customer accepted. The warranty runs from Confirmed (SRS Section 5, lifecycle rules). */
const COVERED_STATUSES: readonly JobStatus[] = ["confirmed", "closed", "warranty"];

export type WarrantyBooking = Pick<CustomerBookingDetail, "id" | "status" | "warrantyDays" | "history">;

export type Warranty =
  /** No warranty to show: the work is not finished, or the option has none. */
  | { state: "none" }
  /** Completed, waiting for the customer to confirm. */
  | { state: "not_started"; days: number }
  | { state: "active" | "expired"; days: number; expiresAt: Timestamp };

/**
 * The job's warranty at a moment in time. The end is the confirmation time plus the option's
 * warranty days; FF-65 stores it as jobs.warranty_expires_at, which then replaces this sum.
 */
export function getWarranty(booking: WarrantyBooking, now: Date = new Date()): Warranty {
  const days = booking.warrantyDays;
  if (!days) return { state: "none" };
  if (booking.status === "completed") return { state: "not_started", days };
  if (!COVERED_STATUSES.includes(booking.status)) return { state: "none" };
  // The latest confirmation counts: a dispute can send a job back to Confirmed.
  const confirmed = booking.history.filter((entry) => entry.to_status === "confirmed").at(-1);
  if (!confirmed) return { state: "none" };
  const expires = Date.parse(confirmed.created_at) + days * DAY_MS;
  // ERD: a claim is accepted only before the expiry.
  return { state: now.getTime() < expires ? "active" : "expired", days, expiresAt: new Date(expires).toISOString() };
}

export type CustomerClaim = WarrantyClaim & { linkedTicket: string | null };

/** Warranty claims on a job, newest first. Call it only for a job already checked as the customer's. */
export function getJobClaims(jobId: Id): CustomerClaim[] {
  const claims: WarrantyClaim[] = mockWarrantyClaims.filter((c) => c.job_id === jobId && c.kind === "warranty");
  return claims
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((claim) => ({ ...claim, linkedTicket: mockJobs.find((j) => j.id === claim.linked_job_id)?.ticket ?? null }));
}

/** Why the customer cannot file a warranty claim now, or null when they can. */
export function claimBlocker(booking: WarrantyBooking, now: Date = new Date()): string | null {
  const warranty = getWarranty(booking, now);
  if (warranty.state === "none") return "This job has no warranty to claim on.";
  if (warranty.state === "not_started") return "The warranty starts when you confirm the finished work.";
  if (warranty.state === "expired") {
    return `The warranty for this job ended on ${formatManila(warranty.expiresAt)}, so a claim can no longer be filed.`;
  }
  if (booking.status === "warranty" || getJobClaims(booking.id).some((claim) => claim.status === "open")) {
    return "You already have an open claim on this job. We will update you when it is reviewed.";
  }
  return null;
}

/** Checks the claim's description. Returns the problem, or null. */
export function claimDescriptionError(description: string): string | null {
  const length = description.trim().length;
  if (length < MIN_CLAIM_DESCRIPTION) return `Describe the problem in at least ${MIN_CLAIM_DESCRIPTION} characters.`;
  if (length > MAX_CLAIM_DESCRIPTION) return `Keep the description under ${MAX_CLAIM_DESCRIPTION} characters.`;
  return null;
}

export const CLAIM_STATUS: Record<ClaimStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Under review", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
  rejected: { label: "Not covered", tone: "danger" },
};

const manila = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

/** A UTC timestamp as a date and time in Asia/Manila (BR-09), wherever the server runs. */
export function formatManila(value: Timestamp): string {
  return manila.format(new Date(value));
}
