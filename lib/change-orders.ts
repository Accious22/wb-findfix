/**
 * Change-order rules for the customer (FF-50; REQ-CUS-06, BR-01, SRS v1.1 Section 5 lifecycle).
 * Used by the screens and checked again in the server action. Reads lib/mock-data.ts until the
 * change_orders table lands (FF-54). Keep the shapes.
 */

import { mockChangeOrders, mockJobs, mockUsers } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";
import type { ChangeOrder, Id, Job, JobStatus, JobStatusHistory, Peso } from "@/types";

export type ChangeOrderDecision = "approved" | "rejected";

export type ChangeOrderView = ChangeOrder & { proposedByName: string; photoUrl: string | null };

export type JobChangeOrders = {
  job: Job;
  /** Every change order on the job, oldest first. */
  orders: ChangeOrderView[];
  /** The one waiting for the customer, if any. */
  pending: ChangeOrderView | null;
  /** The booked price plus approved change orders. */
  currentTotal: Peso;
};

/** ERD: the final price is computed, not stored: price_snapshot plus approved change orders. */
export function finalPrice(job: Job, orders: readonly ChangeOrder[]): Peso {
  return orders
    .filter((order) => order.job_id === job.id && order.status === "approved")
    .reduce((total, order) => total + order.amount, job.price_snapshot);
}

/** Photos live in a private bucket, so FF-54 replaces this with a short-lived signed URL. */
function photoUrl(path: string | null): string | null {
  return path ? "/sample/change-order-outlet.svg" : null;
}

/** The customer's own job with its change orders, or null if it is not theirs (the rule RLS enforces). */
export function getJobChangeOrders(customerId: Id, jobId: Id): JobChangeOrders | null {
  const job: Job | undefined = mockJobs.find((j) => j.id === jobId && j.customer_id === customerId);
  if (!job) return null;
  const orders = (mockChangeOrders as ChangeOrder[])
    .filter((order) => order.job_id === job.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((order) => ({
      ...order,
      proposedByName: mockUsers.find((u) => u.id === order.proposed_by)?.full_name ?? "Your technician",
      photoUrl: photoUrl(order.photo_path),
    }));
  return {
    job,
    orders,
    pending: job.status === "pending_change_approval" ? (orders.find((order) => order.status === "pending") ?? null) : null,
    currentTotal: finalPrice(job, orders),
  };
}

export type DecisionOutcome = {
  /** The change order as decided, with decided_at set. */
  order: ChangeOrder;
  jobStatus: JobStatus;
  history: JobStatusHistory;
  total: Peso;
};

/**
 * The job after the customer decides (Section 5): either way it returns to In Progress. Approving
 * adds the amount to the total; rejecting keeps the price as it was.
 */
export function decisionOutcome(
  { job, currentTotal }: JobChangeOrders,
  pending: ChangeOrder,
  customerId: Id,
  decision: ChangeOrderDecision,
  now: Date = new Date(),
): DecisionOutcome {
  const at = now.toISOString();
  const total = decision === "approved" ? currentTotal + pending.amount : currentTotal;
  return {
    order: { ...pending, status: decision, decided_at: at },
    jobStatus: "in_progress",
    history: {
      job_id: job.id,
      from_status: job.status,
      to_status: "in_progress",
      actor_id: customerId,
      note:
        decision === "approved"
          ? `Extra charge of ${formatCurrency(pending.amount)} approved. New total: ${formatCurrency(total)}.`
          : `Extra charge of ${formatCurrency(pending.amount)} rejected. The total stays ${formatCurrency(total)}.`,
      created_at: at,
    },
    total,
  };
}
