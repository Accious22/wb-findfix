/**
 * Catalog types (SRS v1.1 Section 6, Catalog group; REQ-CUS-01, REQ-ADM-03, BR-02, BR-03).
 */

import type { Id, Peso } from "./common";

/** service_areas: one row per barangay in the pilot city. */
export interface ServiceArea {
  id: Id;
  name: string;
  city: string;
  is_active: boolean;
}

/** barangay_adjacency: each neighbor pair is stored in both directions (BR-06). */
export interface BarangayAdjacency {
  area_id: Id;
  neighbor_area_id: Id;
}

/** service_categories */
export interface ServiceCategory {
  id: Id;
  name: string;
  description: string;
  /** Commission rate as a fraction (0.15 = 15 percent). Null means the default applies (BR-02). */
  commission_rate: number | null;
  /** In the database (0002). Optional until lib/mock-data.ts is replaced (FF-23). */
  is_active?: boolean;
}

/** services: a standardized service within a category. */
export interface Service {
  id: Id;
  category_id: Id;
  name: string;
  description: string;
  is_active: boolean;
}

/** BR-03: a service has up to three fixed-price tiers. */
export type TierLevel = "basic" | "standard" | "complex";

/** service_tiers: a fixed, upfront price with its inclusions and warranty (REQ-CUS-01). */
export interface ServiceTier {
  id: Id;
  service_id: Id;
  level: TierLevel;
  price: Peso;
  inclusions: string[];
  exclusions: string[];
  /** BR-03 defaults: Basic 7, Standard 14, Complex 30. */
  warranty_days: number;
}
