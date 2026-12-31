import { StatusBadge } from "@/components/ui";
import type { JobStatus } from "@/types";

/**
 * A job's status for the customer. A completed job is waiting for the customer to confirm it,
 * so it says so, matching the customer home page.
 */
export function BookingStatusBadge({ status }: { status: JobStatus }) {
  if (status === "completed") return <StatusBadge tone="warning">Awaiting your confirmation</StatusBadge>;
  return <StatusBadge status={status} />;
}
