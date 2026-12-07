/**
 * Identity types (SRS v1.1 Section 2.1 and Section 6, Identity group).
 * Field names are snake_case to match the database columns. Synced with the ERD in FF-06.
 */

import type { Id, Timestamp } from "./common";

/** REQ-ADM-02: every user has exactly one role. Stored in user_roles. */
export type Role = "customer" | "technician" | "coordinator" | "admin";

/** SRS 2.1: customer type attribute. */
export type CustomerType = "household" | "tenant" | "landlord" | "office";

/** profiles: one row per account (REQ-AUTH-03 editable fields: name, phone, barangay). */
export interface Profile {
  id: Id;
  full_name: string;
  email: string;
  phone: string | null;
  /** The user's barangay (service_areas.id). */
  area_id: Id | null;
  /** REQ-ADM-01: a deactivated account cannot log in. */
  is_active: boolean;
  created_at: Timestamp;
}

/** user_roles */
export interface UserRole {
  user_id: Id;
  role: Role;
}

/** customers: customer-only details. */
export interface Customer {
  profile_id: Id;
  customer_type: CustomerType;
}

/** A profile with its role, as screens and route guards use it. */
export interface UserWithRole extends Profile {
  role: Role;
}
