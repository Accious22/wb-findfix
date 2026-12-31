/**
 * Subscription types (docs/diagrams/erd.md, Subscriptions group; REQ-SUB-01 to 05).
 */

import type { DateOnly, Id, Peso, Timestamp } from "./common";

export type SubscriptionStatus = "active" | "paused" | "cancelled";
export type VisitStatus = "scheduled" | "created" | "skipped";
export type InvoiceStatus = "unpaid" | "paid" | "overdue";

/** subscription_plans: defined by the Admin (REQ-SUB-01). */
export interface SubscriptionPlan {
  id: Id;
  name: string;
  description: string;
  /** The service and tier done on every visit. */
  service_tier_id: Id;
  /** Price per billing period. */
  price: Peso;
  visit_interval_days: number;
  /** BR-02: subscriptions use the plan's rate. */
  commission_rate: number;
  is_active: boolean;
}

/** subscriptions: one property on one plan. The subscriber is the property's owner. */
export interface Subscription {
  id: Id;
  plan_id: Id;
  property_id: Id;
  status: SubscriptionStatus;
  started_on: DateOnly;
  next_visit_on: DateOnly;
  created_at: Timestamp;
}

/** subscription_visits: one row per due visit; job_id is set once its job is created (REQ-SUB-03). */
export interface SubscriptionVisit {
  id: Id;
  subscription_id: Id;
  due_date: DateOnly;
  job_id: Id | null;
  status: VisitStatus;
  created_at: Timestamp;
}

/** subscription_invoices: one per billing period, tagged by the Coordinator (REQ-SUB-04). */
export interface SubscriptionInvoice {
  id: Id;
  subscription_id: Id;
  period_start: DateOnly;
  period_end: DateOnly;
  /** Plan price at billing. */
  amount: Peso;
  due_date: DateOnly;
  status: InvoiceStatus;
  tagged_by: Id | null;
  tagged_at: Timestamp | null;
}
