"use server";

import { decisionOutcome, getJobChangeOrders, type ChangeOrderDecision, type DecisionOutcome } from "@/lib/change-orders";
import { mockUserByRole } from "@/lib/mock-data";

export type DecideResult = { status: "error"; message: string } | { status: "done"; outcome: DecisionOutcome };

/**
 * Records the customer's decision on an extra charge, after checking it again on the server (SEC-05).
 * Saving the decision and the job status needs the change_orders table (FF-54) and the status rules
 * (FF-45); until then this returns the outcome against sample data and saves nothing.
 */
export async function decideChangeOrder(
  jobId: string,
  orderId: string,
  decision: ChangeOrderDecision,
  /** The amount on the customer's screen, so they never approve a different one. */
  shownAmount: number,
): Promise<DecideResult> {
  // A Server Action can be called with any payload, so check the values before using them.
  if (decision !== "approved" && decision !== "rejected") {
    return { status: "error", message: "Choose Approve or Reject." };
  }
  // The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
  const customerId = mockUserByRole.customer.id;
  const changeOrders = getJobChangeOrders(customerId, String(jobId));
  if (!changeOrders) return { status: "error", message: "We could not find that booking." };
  const { pending } = changeOrders;
  if (!pending || pending.id !== orderId) {
    return { status: "error", message: "This extra charge is no longer waiting for a decision. Reload the page to see the latest." };
  }
  if (pending.amount !== shownAmount) {
    return { status: "error", message: "The amount changed since you opened this page. Reload the page and check it again." };
  }
  return { status: "done", outcome: decisionOutcome(changeOrders, pending, customerId, decision) };
}
