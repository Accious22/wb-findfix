/**
 * Money types (SRS v1.1 Section 6, Money group; ERD v1 payments; REQ-CUS-09, REQ-PAY-01).
 */

import type { Id, Peso, Timestamp } from "./common";

export type PaymentKind = "job" | "cancellation_fee" | "no_show_fee";

/** REQ-PAY-01: recorded manually, no payment gateway. */
export type PaymentMethod = "cash" | "gcash" | "bank_transfer";

export type PaymentStatus = "submitted" | "verified" | "rejected";

/** payments: one payment the customer submits and the Coordinator verifies or rejects. */
export interface Payment {
  id: Id;
  job_id: Id;
  kind: PaymentKind;
  method: PaymentMethod;
  amount: Peso;
  reference_no: string | null;
  /** Object path in a private bucket. */
  proof_path: string | null;
  status: PaymentStatus;
  rejection_reason: string | null;
  verified_by: Id | null;
  verified_at: Timestamp | null;
  /** Set when the payment is verified. */
  receipt_no: string | null;
  created_at: Timestamp;
}
