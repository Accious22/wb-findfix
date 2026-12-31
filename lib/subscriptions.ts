/**
 * Subscription rules and read helpers (FF-69; REQ-CUS-12, REQ-SUB-02, 04, 05).
 * They read lib/mock-data.ts until the subscription tables land (FF-75); invoice tagging and the
 * overdue hold on new visits are enforced by FF-76. Every read takes the customer's ID and returns
 * only that customer's rows, the same rule RLS will enforce.
 */

import { addDays, isDateOnly } from "@/lib/dates";
import {
  mockAreas,
  mockCustomers,
  mockProperties,
  mockServices,
  mockSubscriptionInvoices,
  mockSubscriptionPlans,
  mockSubscriptions,
  mockSubscriptionVisits,
  mockTiers,
} from "@/lib/mock-data";
import type {
  CustomerType,
  DateOnly,
  Id,
  Peso,
  Property,
  Subscription,
  SubscriptionInvoice,
  SubscriptionPlan,
  SubscriptionStatus,
  SubscriptionVisit,
  TierLevel,
} from "@/types";

/**
 * The customer these screens show: the sample landlord, because only landlords and offices can
 * subscribe. The signed-in customer replaces it when the tables are connected.
 */
export function currentSubscriberId(): Id {
  return "user-customer-carlo";
}

/** REQ-SUB-02: plans are for landlords and offices. */
const SUBSCRIBER_TYPES: readonly CustomerType[] = ["landlord", "office"];

export function canSubscribe(customerId: Id): boolean {
  const customer = mockCustomers.find((c) => c.profile_id === customerId);
  return customer !== undefined && SUBSCRIBER_TYPES.includes(customer.customer_type);
}

// ---------------------------------------------------------------- Visit dates

/** The first visit falls in the first billing period, from tomorrow. */
export function firstVisitRange(plan: Pick<SubscriptionPlan, "visit_interval_days">, today: DateOnly) {
  return { min: addDays(today, 1), max: addDays(today, plan.visit_interval_days) };
}

export function intervalLabel(days: number): string {
  if (days === 7) return "every week";
  if (days === 30) return "every month";
  if (days === 90) return "every 3 months";
  if (days === 365) return "every year";
  return `every ${days} days`;
}

// ---------------------------------------------------------------- Plans

export type PlanDetail = SubscriptionPlan & {
  serviceName: string;
  tierLevel: TierLevel | null;
  inclusions: string[];
  exclusions: string[];
};

function toPlanDetail(plan: SubscriptionPlan): PlanDetail {
  const tier = mockTiers.find((t) => t.id === plan.service_tier_id);
  return {
    ...plan,
    serviceName: mockServices.find((s) => s.id === tier?.service_id)?.name ?? "Service",
    tierLevel: tier?.level ?? null,
    inclusions: tier?.inclusions ?? [],
    exclusions: tier?.exclusions ?? [],
  };
}

/** Plans open for new subscriptions. */
export function getPlans(): PlanDetail[] {
  return mockSubscriptionPlans.filter((plan) => plan.is_active).map(toPlanDetail);
}

export function getPlan(planId: Id): PlanDetail | null {
  return getPlans().find((plan) => plan.id === planId) ?? null;
}

// ---------------------------------------------------------------- The customer's subscriptions

export type SubscriptionDetail = Subscription & {
  planName: string;
  price: Peso;
  visitIntervalDays: number;
  propertyLabel: string;
  address: string;
  /** Visits still to come, soonest first. */
  upcomingVisits: SubscriptionVisit[];
  /** Newest billing period first. */
  invoices: SubscriptionInvoice[];
};

function fullAddress(property: Property): string {
  const area = mockAreas.find((a) => a.id === property.area_id);
  return area ? `${property.address_line}, ${area.name}` : property.address_line;
}

function ownedProperties(customerId: Id): Property[] {
  return mockProperties.filter((p) => p.customer_id === customerId);
}

const STATUS_ORDER: Record<SubscriptionStatus, number> = { active: 0, paused: 1, cancelled: 2 };

/**
 * The customer's subscriptions: active, then paused, then cancelled. Pass today to leave out visits
 * whose date has passed.
 */
export function getSubscriptions(customerId: Id, today: DateOnly = ""): SubscriptionDetail[] {
  const properties = ownedProperties(customerId);
  return mockSubscriptions
    .flatMap((subscription: Subscription) => {
      const property = properties.find((p) => p.id === subscription.property_id);
      // An inactive plan keeps its current subscribers, so look at every plan, not only open ones.
      const plan = mockSubscriptionPlans.find((p) => p.id === subscription.plan_id);
      if (!property || !plan) return [];
      return [
        {
          ...subscription,
          planName: plan.name,
          price: plan.price,
          visitIntervalDays: plan.visit_interval_days,
          propertyLabel: property.label,
          address: fullAddress(property),
          upcomingVisits: mockSubscriptionVisits
            .filter((v) => v.subscription_id === subscription.id && v.status !== "skipped" && v.due_date >= today)
            .sort((a, b) => a.due_date.localeCompare(b.due_date)),
          invoices: mockSubscriptionInvoices
            .filter((i) => i.subscription_id === subscription.id)
            .sort((a, b) => b.period_start.localeCompare(a.period_start)),
        },
      ];
    })
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.created_at.localeCompare(a.created_at));
}

/** REQ-SUB-04: an overdue invoice puts new visits on hold until it is paid. */
export function hasOverdueInvoice(invoices: Pick<SubscriptionInvoice, "status">[]): boolean {
  return invoices.some((invoice) => invoice.status === "overdue");
}

export type SubscribableProperty = {
  id: Id;
  label: string;
  address: string;
  /** True when the property already has an active or paused subscription to this plan. */
  alreadySubscribed: boolean;
};

export function getSubscribableProperties(customerId: Id, planId: Id): SubscribableProperty[] {
  return ownedProperties(customerId).map((property) => ({
    id: property.id,
    label: property.label,
    address: fullAddress(property),
    alreadySubscribed: mockSubscriptions.some(
      (s: Subscription) => s.property_id === property.id && s.plan_id === planId && s.status !== "cancelled",
    ),
  }));
}

// ---------------------------------------------------------------- Subscribe

export type SubscribeErrors = { form?: string; properties?: string; firstVisit?: string };

export type SubscribeOutcome = {
  planName: string;
  firstVisitOn: DateOnly;
  properties: { id: Id; label: string }[];
  /** Total per billing period for the chosen properties. */
  total: Peso;
};

export type SubscribeCheck = { ok: true; outcome: SubscribeOutcome } | { ok: false; errors: SubscribeErrors };

/** Every rule for a new subscription. The price always comes from the plan, never from the browser. */
export function checkSubscribe(
  customerId: Id,
  planId: Id,
  propertyIds: Id[],
  firstVisitOn: DateOnly,
  today: DateOnly,
): SubscribeCheck {
  if (!canSubscribe(customerId)) {
    return { ok: false, errors: { form: "Maintenance plans are for landlord and office accounts." } };
  }
  const plan = getPlan(planId);
  if (!plan) return { ok: false, errors: { form: "This plan is no longer available." } };

  const errors: SubscribeErrors = {};
  const properties = getSubscribableProperties(customerId, planId);
  const chosen = [...new Set(propertyIds)].map((id) => properties.find((p) => p.id === id));
  if (chosen.length === 0) errors.properties = "Choose at least one property.";
  else if (chosen.some((p) => p === undefined)) errors.properties = "We could not find one of those properties.";
  else if (chosen.some((p) => p?.alreadySubscribed)) errors.properties = "One of those properties is already on this plan.";

  const range = firstVisitRange(plan, today);
  if (!firstVisitOn) errors.firstVisit = "Choose the date of the first visit.";
  else if (!isDateOnly(firstVisitOn) || firstVisitOn < range.min || firstVisitOn > range.max) {
    errors.firstVisit = `Choose a date from tomorrow up to ${plan.visit_interval_days} days from today.`;
  }
  if (errors.properties || errors.firstVisit) return { ok: false, errors };

  return {
    ok: true,
    outcome: {
      planName: plan.name,
      firstVisitOn,
      properties: chosen.flatMap((p) => (p ? [{ id: p.id, label: p.label }] : [])),
      total: plan.price * chosen.length,
    },
  };
}

// ---------------------------------------------------------------- Pause, resume, cancel (REQ-SUB-05)

export type SubscriptionChange = "pause" | "resume" | "cancel";

/** The status each change leads to, and the statuses it can start from. Cancelled is final. */
const CHANGES: Record<SubscriptionChange, { from: SubscriptionStatus[]; to: SubscriptionStatus }> = {
  pause: { from: ["active"], to: "paused" },
  resume: { from: ["paused"], to: "active" },
  cancel: { from: ["active", "paused"], to: "cancelled" },
};

export function isSubscriptionChange(value: unknown): value is SubscriptionChange {
  return typeof value === "string" && Object.hasOwn(CHANGES, value);
}

/** The new status, or null when the change is not allowed from the current one. */
export function nextStatus(current: SubscriptionStatus, change: SubscriptionChange): SubscriptionStatus | null {
  return CHANGES[change].from.includes(current) ? CHANGES[change].to : null;
}
