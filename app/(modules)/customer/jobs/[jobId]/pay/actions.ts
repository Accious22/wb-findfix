"use server";

import { mockUserByRole } from "@/lib/mock-data";
import { checkPayment, type PaymentField, type PaymentInput } from "@/lib/payment-rules";
import { getJobPayments } from "@/lib/payments";
import type { Payment } from "@/types";

export type SubmitPaymentResult =
  | { status: "invalid"; errors: Partial<Record<PaymentField, string>> }
  | { status: "error"; message: string }
  | { status: "submitted"; payment: Payment };

/**
 * Submits a payment for the Coordinator to verify, after checking it again on the server (SEC-05).
 * Saving it and uploading the proof to the private bucket needs the payments table (FF-54); until
 * then this returns the payment against sample data and saves nothing. Only the proof's name, type,
 * and size are sent, so FF-54 must check the stored file itself.
 */
export async function submitPayment(jobId: string, input: PaymentInput, shownAmount: number): Promise<SubmitPaymentResult> {
  // A Server Action can be called with any payload, so check the shape before reading fields.
  if (!input || typeof input !== "object") return { status: "error", message: "Something went wrong. Please try again." };

  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const jobPayments = getJobPayments(mockUserByRole.customer.id, String(jobId));
  if (!jobPayments) return { status: "error", message: "We could not find that booking." };
  if (!jobPayments.submission.allowed) return { status: "error", message: jobPayments.submission.reason };

  const proof = input.proof && typeof input.proof === "object" ? input.proof : null;
  const result = checkPayment({
    method: String(input.method ?? ""),
    referenceNo: String(input.referenceNo ?? ""),
    proof: proof && { name: String(proof.name ?? ""), type: String(proof.type ?? ""), size: Number(proof.size) },
  });
  if (!result.ok) return { status: "invalid", errors: result.errors };

  // The amount comes from the job, never from the browser. The customer must have seen the same one.
  const { job, amountDue } = jobPayments;
  if (amountDue !== shownAmount) {
    return { status: "error", message: "The amount due changed since you opened this page. Reload the page and check it again." };
  }

  const at = new Date().toISOString();
  return {
    status: "submitted",
    payment: {
      id: `pay-${job.id}-${at}`,
      job_id: job.id,
      kind: "job",
      method: result.method,
      amount: amountDue,
      reference_no: result.referenceNo,
      proof_path: null,
      status: "submitted",
      rejection_reason: null,
      verified_by: null,
      verified_at: null,
      receipt_no: null,
      created_at: at,
    },
  };
}
