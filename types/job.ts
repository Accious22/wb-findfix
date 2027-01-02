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
  created_at?: Timestamp;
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
  /*
   * ERD columns added by migration 0003 (FF-24). Optional until lib/mock-data.ts is replaced by
   * the database, so the sample data still type-checks.
   */
  /** REQ-AI-04: set when the AI assessment falls back to manual review. */
  needs_review?: boolean;
  /** BR-03: set when the customer confirms the job. */
  warranty_expires_at?: Timestamp | null;
  updated_at?: Timestamp;
}

/** job_status_history: every transition with its time and actor. */
export interface JobStatusHistory {
  /** Optional until the sample data is replaced by the database (FF-24). */
  id?: Id;
  job_id: Id;
  from_status: JobStatus | null;
  to_status: JobStatus;
  actor_id: Id | null;
  note: string | null;
  created_at: Timestamp;
}

/**
 * availability_slots: a technician's weekly window (day_of_week) or dated window or block
 * (specific_date), never both (REQ-TEC-02). Times are HH:MM:SS in Asia/Manila time.
 */
export interface AvailabilitySlot {
  id: Id;
  technician_id: Id;
  /** 0 Sunday to 6 Saturday; null for a dated row. */
  day_of_week: number | null;
  specific_date: DateOnly | null;
  start_time: string;
  end_time: string;
  /** True blocks the window on specific_date. */
  is_blocked: boolean;
}
