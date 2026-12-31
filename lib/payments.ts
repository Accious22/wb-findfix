/**
 * Customer payments and receipts (FF-49; REQ-CUS-09, REQ-PAY-01, REQ-PAY-05, BR-07). Reads
 * lib/mock-data.ts until the payments table lands (FF-54). Every function takes the customer's ID
 * and only returns that customer's payments, the same rule RLS enforces.
 */

import { getJobChangeOrders } from "@/lib/change-orders";
import { getCustomerBooking, type CustomerBookingDetail } from "@/lib/customer-jobs";
import { mockPayments, mockUsers } from "@/lib/mock-data";
import type { ChangeOrder, Id, Job, Payment, Peso } from "@/types";

export type JobPayments = {
  job: Job;
  /** The booked price plus approved change orders. */
  amountDue: Peso;
  approvedCharges: ChangeOrder[];
  /** Payments for the job itself, newest first. Fees are separate (BR-04, FF-47). */
  payments: Payment[];
  /** Whether the customer can submit a payment now, or why not. */
  submission: { allowed: true } | { allowed: false; reason: string };
};

/** BR-07: the customer confirms the work, then pays, then the Coordinator verifies and closes the job. */
function submissionFor(job: Job, payments: readonly Payment[]): JobPayments["submission"] {
  if (payments.some((p) => p.status === "verified")) return { allowed: false, reason: "This booking is already paid." };
  if (payments.some((p) => p.status === "submitted")) {
    return { allowed: false, reason: "We are checking the payment you sent. You will see the result here." };
  }
  switch (job.status) {
    case "confirmed":
      return { allowed: true };
    case "completed":
      return { allowed: false, reason: "Confirm that the work is done first, then you can pay." };
    case "disputed":
      return { allowed: false, reason: "Payment is on hold while we look into your dispute." };
    case "cancelled":
      return { allowed: false, reason: "This booking was cancelled, so there is no job price to pay." };
    case "closed":
    case "warranty":
      return { allowed: false, reason: "This booking is closed, so there is nothing to pay." };
    default:
      return { allowed: false, reason: "You can pay after the work is done and you confirm it." };
  }
}

/** The customer's own job with its payments, or null if it is not theirs. */
export function getJobPayments(customerId: Id, jobId: Id): JobPayments | null {
  const changeOrders = getJobChangeOrders(customerId, jobId);
  if (!changeOrders) return null;
  const { job, orders, currentTotal } = changeOrders;
  const payments = (mockPayments as Payment[])
    .filter((p) => p.job_id === job.id && p.kind === "job")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return {
    job,
    amountDue: currentTotal,
    approvedCharges: orders.filter((order) => order.status === "approved"),
    payments,
    submission: submissionFor(job, payments),
  };
}

export type Receipt = {
  payment: Payment & { receipt_no: string; verified_at: string };
  booking: CustomerBookingDetail;
  customerName: string;
  verifiedByName: string;
  approvedCharges: ChangeOrder[];
};

/** The receipt for one verified payment, or null. Submitted and rejected payments have none (REQ-PAY-05). */
export function getReceipt(customerId: Id, jobId: Id, paymentId: Id): Receipt | null {
  const jobPayments = getJobPayments(customerId, jobId);
  const booking = getCustomerBooking(customerId, jobId);
  const payment = jobPayments?.payments.find((p) => p.id === paymentId);
  if (!jobPayments || !booking || !payment) return null;
  const { receipt_no, verified_at } = payment;
  if (payment.status !== "verified" || !receipt_no || !verified_at) return null;
  return {
    payment: { ...payment, receipt_no, verified_at },
    booking,
    customerName: mockUsers.find((u) => u.id === customerId)?.full_name ?? "Customer",
    verifiedByName: mockUsers.find((u) => u.id === payment.verified_by)?.full_name ?? "FindFIX Coordinator",
    approvedCharges: jobPayments.approvedCharges,
  };
}
