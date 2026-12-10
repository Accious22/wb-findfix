import type { ReactNode } from "react";
import { cn } from "./cn";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-gray-100 text-gray-700 ring-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700",
  info: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-900",
  success: "bg-green-50 text-green-700 ring-green-200 dark:bg-green-950 dark:text-green-300 dark:ring-green-900",
  warning: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900",
  danger: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
};

/** Job statuses from the SRS, Section 5 (Job Lifecycle). */
export const JOB_STATUSES = [
  "Requested",
  "Awaiting Assignment",
  "Escalated",
  "Assigned",
  "En Route",
  "Arrived",
  "In Progress",
  "Pending Change Approval",
  "Completed",
  "Confirmed",
  "Closed",
  "Cancelled",
  "Disputed",
  "Warranty",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const jobStatusTone: Record<JobStatus, BadgeTone> = {
  Requested: "neutral",
  "Awaiting Assignment": "neutral",
  Escalated: "danger",
  Assigned: "info",
  "En Route": "info",
  Arrived: "info",
  "In Progress": "info",
  "Pending Change Approval": "warning",
  Completed: "success",
  Confirmed: "success",
  Closed: "success",
  Cancelled: "neutral",
  Disputed: "danger",
  Warranty: "warning",
};

export type StatusBadgeProps =
  | { status: JobStatus; tone?: never; children?: never; className?: string }
  | { status?: never; tone?: BadgeTone; children: ReactNode; className?: string };

/** Pill label. Pass a job status to get its standard color, or set tone and children for anything else. */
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
      {status ?? children}
    </span>
  );
}
