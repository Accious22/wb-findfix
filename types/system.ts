/**
 * System types (SRS v1.1 Section 6, System group; ERD v1 notifications and app_settings).
 */

import type { Id, Peso, Timestamp } from "./common";

/** notification_type enum (ERD v1). */
export type NotificationType =
  | "offer_received"
  | "job_assigned"
  | "status_changed"
  | "change_order"
  | "payment_verified"
  | "claim_update";

/** notifications: one in-app message for one user (REQ-NTF-01). */
export interface Notification {
  id: Id;
  recipient_id: Id;
  job_id: Id | null;
  type: NotificationType;
  title: string;
  body: string;
  read_at: Timestamp | null;
  created_at: Timestamp;
}

/** app_settings values the Admin sets (REQ-ADM-04). Stored as key and jsonb value rows. */
export interface AppSettings {
  default_commission_rate: number;
  /** BR-04: charged for a cancellation or reschedule within 24 hours of the slot. */
  cancellation_fee: Peso;
  /** BR-04: charged for a customer no-show. */
  trip_fee: Peso;
  weekly_job_cap: number;
  auto_confirm_hours: number;
  offer_window_minutes: number;
  ai_enabled: boolean;
  ai_daily_limit: number;
  subscription_lead_days: number;
}
