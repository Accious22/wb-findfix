import type { ReactNode } from "react";
import type { JobStatus } from "@/types";
import { cn } from "./cn";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-gray-100 text-gray-700 ring-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700",
  info: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-900",
  success: "bg-green-50 text-green-700 ring-green-200 dark:bg-green-950 dark:text-green-300 dark:ring-green-900",
  warning: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900",
  danger: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
};

/** Display label for each job status the database returns (SRS Section 5). */
export const jobStatusLabel: Record<JobStatus, string> = {
  requested: "Requested",
  awaiting_assignment: "Awaiting Assignment",
  escalated: "Escalated",
  assigned: "Assigned",
  en_route: "En Route",
  arrived: "Arrived",
  in_progress: "In Progress",
  pending_change_approval: "Pending Change Approval",
  completed: "Completed",
  confirmed: "Confirmed",
  closed: "Closed",
  cancelled: "Cancelled",
  disputed: "Disputed",
  warranty: "Warranty",
};

export const jobStatusTone: Record<JobStatus, BadgeTone> = {
  requested: "neutral",
  awaiting_assignment: "neutral",
  escalated: "danger",
  assigned: "info",
  en_route: "info",
  arrived: "info",
  in_progress: "info",
  pending_change_approval: "warning",
  completed: "success",
  confirmed: "success",
  closed: "success",
  cancelled: "neutral",
  disputed: "danger",
  warranty: "warning",
};

/** Every job status, in lifecycle order. */
export const JOB_STATUSES = Object.keys(jobStatusLabel) as JobStatus[];

export type StatusBadgeProps =
  | { status: JobStatus; tone?: never; children?: never; className?: string }
  | { status?: never; tone?: BadgeTone; children: ReactNode; className?: string };

/**
 * Pill label. Pass a job status straight from the database (`<StatusBadge status={job.status} />`)
 * to get its standard label and color, or set tone and children for anything else.
 */
export function StatusBadge({ status, tone, children, className }: StatusBadgeProps) {
  const resolvedTone = status ? jobStatusTone[status] : (tone ?? "neutral");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        tones[resolvedTone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status ? jobStatusLabel[status] : children}
    </span>
  );
}
