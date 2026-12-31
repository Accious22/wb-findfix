/**
 * Payment form rules (FF-49; REQ-CUS-09, REQ-PAY-01). No data access here, so the form can use
 * them in the browser and the server action can run the same checks again (SEC-05).
 */

import type { PaymentMethod, PaymentStatus } from "@/types";

export const PAYMENT_METHODS: readonly PaymentMethod[] = ["cash", "gcash", "bank_transfer"];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  bank_transfer: "Bank Transfer",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  submitted: "Submitted",
  verified: "Verified",
  rejected: "Rejected",
};

export const PROOF_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const MAX_REFERENCE = 40;

/** What the server needs to know about the proof file. The file itself goes to Storage (FF-54). */
export type ProofFile = { name: string; type: string; size: number };

export type PaymentInput = { method: string; referenceNo: string; proof: ProofFile | null };

export type PaymentField = "method" | "referenceNo" | "proof";

export type PaymentCheck =
  | { ok: true; method: PaymentMethod; referenceNo: string | null; proof: ProofFile | null }
  | { ok: false; errors: Partial<Record<PaymentField, string>> };

/**
 * GCash and Bank Transfer need a reference number or a proof file. Cash is handed to the
 * technician, so both are optional; an official receipt number or photo can still be added.
 */
export function checkPayment(input: PaymentInput): PaymentCheck {
  const errors: Partial<Record<PaymentField, string>> = {};
  const method = PAYMENT_METHODS.find((m) => m === input.method);
  const referenceNo = input.referenceNo.trim().replace(/\s+/g, " ");
  const { proof } = input;

  if (!method) errors.method = "Choose how you paid.";
  if (referenceNo && (referenceNo.length > MAX_REFERENCE || !/^[A-Za-z0-9][A-Za-z0-9 -]{3,}$/.test(referenceNo))) {
    errors.referenceNo = `Enter 4 to ${MAX_REFERENCE} letters, numbers, spaces, or dashes, as shown on your receipt.`;
  }
  if (proof && !PROOF_TYPES.includes(proof.type)) errors.proof = "Upload a JPG, PNG, WebP, or PDF file.";
  else if (proof && !(proof.size > 0 && proof.size <= MAX_PROOF_BYTES)) errors.proof = "Upload a file up to 5 MB.";
  if (method && method !== "cash" && !referenceNo && !proof) {
    errors.referenceNo = "Enter the reference number, or upload proof below.";
  }

  if (!method || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, method, referenceNo: referenceNo || null, proof };
}
