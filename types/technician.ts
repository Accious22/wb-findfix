/**
 * Technician types (SRS v1.1 Section 6, Identity and Technician groups; REQ-TEC-01, REQ-COR-01, BR-06).
 */

import type { Id, Timestamp } from "./common";

/**
 * REQ-COR-01: applications are approved or rejected, and an approved technician is
 * Active, Suspended, or Inactive. Only Active technicians receive offers (BR-06).
 */
export type TechnicianStatus = "pending" | "rejected" | "active" | "suspended" | "inactive";

/** technicians */
export interface Technician {
  profile_id: Id;
  status: TechnicianStatus;
  /** BR-06 proximity: the home barangay, one of the technician's service areas. */
  home_area_id: Id;
  experience_years: number;
  bio: string | null;
  /** Set when a Coordinator approves the application (BR-06 tie-break: earlier approval). */
  approved_at: Timestamp | null;
}

/** technician_skills: categories the technician can do. */
export interface TechnicianSkill {
  technician_id: Id;
  category_id: Id;
}

/** technician_service_areas: barangays the technician serves. */
export interface TechnicianServiceArea {
  technician_id: Id;
  area_id: Id;
}
