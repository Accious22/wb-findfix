import { connection, NextResponse } from "next/server";
import { getCustomerJobTracker, simulateNextStatus } from "@/lib/job-tracker";
import { mockUserByRole } from "@/lib/mock-data";

/**
 * Tracker data for one of the customer's jobs (FF-40). The tracker page polls GET as the
 * fallback for Supabase Realtime (REQ-NTF-03), and refetches it when a realtime event arrives.
 *
 * It sits under /customer so the proxy (FF-13) only lets signed-in customers reach it.
 * Another customer's job, or one that does not exist, returns the same 404 (REQ-CUS-04).
 */

// The signed-in customer replaces the sample customer when the jobs tables land (FF-24),
// the same as the My jobs pages.
const customerId = mockUserByRole.customer.id;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(_request: Request, ctx: RouteContext<"/customer/jobs/[jobId]/track/data">) {
  // Cache Components is on: without this the build could prerender a stored snapshot.
  await connection();
  const { jobId } = await ctx.params;
  const tracker = getCustomerJobTracker(customerId, jobId);
  if (!tracker) return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  return NextResponse.json(tracker, { headers: NO_STORE });
}

/** Development only: moves the sample job to its next status so reviewers can watch it update. */
export async function POST(_request: Request, ctx: RouteContext<"/customer/jobs/[jobId]/track/data">) {
  await connection();
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  const { jobId } = await ctx.params;
  const tracker = simulateNextStatus(customerId, jobId);
  if (!tracker) return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  return NextResponse.json(tracker, { headers: NO_STORE });
}
