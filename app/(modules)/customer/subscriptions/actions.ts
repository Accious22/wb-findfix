"use server";

import { manilaToday } from "@/lib/dates";
import {
  checkSubscribe,
  currentSubscriberId,
  getSubscriptions,
  isSubscriptionChange,
  nextStatus,
  type SubscribeErrors,
  type SubscribeOutcome,
} from "@/lib/subscriptions";
import type { SubscriptionStatus } from "@/types";

export type SubscribeResult = { status: "invalid"; errors: SubscribeErrors } | { status: "done"; outcome: SubscribeOutcome };

export type ChangeResult = { status: "error"; message: string } | { status: "done"; newStatus: SubscriptionStatus };

/**
 * Checks a new subscription on the server (SEC-05). Saving it needs the tables from FF-75; until
 * then this returns the outcome against sample data and saves nothing.
 */
export async function subscribe(planId: string, propertyIds: string[], firstVisitOn: string): Promise<SubscribeResult> {
  // A Server Action can be called with anything, so do not trust the argument types.
  const ids = Array.isArray(propertyIds) ? propertyIds.map(String) : [];
  const check = checkSubscribe(currentSubscriberId(), String(planId), ids, String(firstVisitOn ?? ""), manilaToday());
  return check.ok ? { status: "done", outcome: check.outcome } : { status: "invalid", errors: check.errors };
}

/**
 * Pauses, resumes, or cancels one of the customer's own subscriptions (REQ-SUB-05). Saves nothing
 * until FF-75, so the browser sends the status it is showing; the saved row replaces it then.
 */
export async function changeSubscription(
  subscriptionId: string,
  change: string,
  shownStatus: SubscriptionStatus,
): Promise<ChangeResult> {
  if (!isSubscriptionChange(change)) return { status: "error", message: "That change is not available." };
  const owned = getSubscriptions(currentSubscriberId()).some((s) => s.id === String(subscriptionId));
  if (!owned) return { status: "error", message: "We could not find that subscription." };
  const newStatus = nextStatus(shownStatus, change);
  if (!newStatus) return { status: "error", message: `A ${String(shownStatus)} subscription cannot be changed this way.` };
  return { status: "done", newStatus };
}
