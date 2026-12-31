/**
 * Job types (SRS v1.1 Section 5 and Section 6, Jobs group; REQ-CUS-02 to 04, REQ-PAY-04).
 */

import type { DateOnly, Id, Peso, Timestamp } from "./common";

/** Every status in the SRS v1.1 Section 5 state diagram. */
export type JobStatus =
  | "requested"
  | "awaiting_assignment"
  | "escalated"
  | "assigned"
  | "en_route"
  | "arrived"
  | "in_progress"
  | "pending_change_approval"
  | "completed"
  | "confirmed"
  | "closed"
  | "cancelled"
  | "disputed"
  | "warranty";

/** Statuses a job never leaves. */
export const TERMINAL_JOB_STATUSES: readonly JobStatus[] = ["closed", "cancelled"];

/** properties: a customer's saved address or unit (REQ-CUS-11). */
export interface Property {
  id: Id;
  customer_id: Id;
  label: string;
  address_line: string;
  area_id: Id;
}

/** jobs: one booking with its ticket. */
export interface Job {
  id: Id;
  /** REQ-CUS-04: unique ticket, format FIX-YYYY-NNNNNN. */
  ticket: string;
  customer_id: Id;
  property_id: Id;
  service_tier_id: Id;
  technician_id: Id | null;
  status: JobStatus;
  scheduled_date: DateOnly;
  /** Slot start and end, HH:MM in Asia/Manila time. */
  slot_start: string;
  slot_end: string;
  /** REQ-CUS-03 and REQ-PAY-04: price and rate locked at booking. */
  price_snapshot: Peso;
  commission_rate_snapshot: number;
  /** REQ-AI-05: set when the AI safety flag is raised. */
  is_urgent: boolean;
  description: string | null;
  created_at: Timestamp;
}

/** job_status_history: every transition with its time and actor. */
export interface JobStatusHistory {
  job_id: Id;
  from_status: JobStatus | null;
  to_status: JobStatus;
  actor_id: Id | null;
  note: string | null;
  created_at: Timestamp;
}

/** photo_kind enum (ERD v1). */
export type JobPhotoKind = "booking" | "before" | "after";

/** job_photos: a photo of the problem or the proof of work (REQ-TEC-05). */
export interface JobPhoto {
  id: Id;
  job_id: Id;
  uploaded_by: Id;
  kind: JobPhotoKind;
  /** Path in a private bucket (SEC-07). Sample photos use a path under public/. */
  storage_path: string;
  created_at: Timestamp;
}
