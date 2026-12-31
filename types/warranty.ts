/**
 * Warranty claim types (ERD v1, Quality group; REQ-CUS-10, REQ-WAR-01, REQ-WAR-02).
 */

import type { Id, Timestamp } from "./common";

/** claim_kind, claim_status, and claim_resolution enums (ERD v1). */
export type ClaimKind = "warranty" | "dispute";
export type ClaimStatus = "open" | "resolved" | "rejected";
export type ClaimResolution = "accepted" | "rework" | "refund";

/** warranty_claims: a customer's complaint about finished work (FF-64). */
export interface WarrantyClaim {
  id: Id;
  /** The original job. */
  job_id: Id;
  kind: ClaimKind;
  description: string;
  status: ClaimStatus;
  resolution: ClaimResolution | null;
  resolution_note: string | null;
  /** The rework ticket created for a valid claim (REQ-WAR-02). */
  linked_job_id: Id | null;
  resolved_by: Id | null;
  resolved_at: Timestamp | null;
  created_at: Timestamp;
}
