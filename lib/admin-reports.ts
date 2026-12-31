/**
 * Business report for the Admin dashboard (FF-71, REQ-ADM-06). It reads lib/mock-data.ts until the
 * report queries land (FF-77); swap the body of getAdminReport for them and keep the shape.
 *
 * Every number uses the jobs whose scheduled date is inside the range:
 * - Revenue: prices of Closed jobs, because a job closes only after its payment is verified (BR-07).
 *   Approved change orders join the price when their table lands (FF-54).
 * - Commission: price times the rate locked on the job, for the same Closed jobs (BR-02, REQ-PAY-02).
 * - Repeat customers: customers with a job in the range who have booked two or more jobs by its end.
 * - Utilization: jobs taken, divided by the weekly job cap (BR-06) times the weeks in the range.
 *   The SRS does not define utilization, so this uses the capacity figure it already has.
 */

import { addDays, isDateOnly } from "@/lib/dates";
import { mockJobs, mockTechnicians, mockUsers } from "@/lib/mock-data";
import type { DateOnly, Id, Job, JobStatus, Peso } from "@/types";

/** Default of app_settings.weekly_job_cap (BR-06). Read it from settings when they land (FF-73). */
export const WEEKLY_JOB_CAP = 10;

/** Sample star ratings by job, until the reviews table lands (FF-64). */
const SAMPLE_RATINGS: { job_id: Id; stars: number }[] = [{ job_id: "job-1", stars: 5 }];

/** Statuses where no technician has the job, so it does not count as their work. */
const NOT_TAKEN: readonly JobStatus[] = ["requested", "awaiting_assignment", "escalated", "cancelled"];

// ---------------------------------------------------------------- Date range

export type DateRange = { from: DateOnly; to: DateOnly };

export const RANGE_PRESETS = [7, 30, 90, 365] as const;
const DEFAULT_DAYS = 90;

/** The last N days, ending today. */
export function lastDays(days: number, today: DateOnly): DateRange {
  return { from: addDays(today, 1 - days), to: today };
}

/** The range in the URL, or the default with a message when the dates are not usable. */
export function parseRange(from: unknown, to: unknown, today: DateOnly): { range: DateRange; error: string | null } {
  const fallback = lastDays(DEFAULT_DAYS, today);
  if (!from && !to) return { range: fallback, error: null };
  if (typeof from !== "string" || typeof to !== "string" || !isDateOnly(from) || !isDateOnly(to)) {
    return { range: fallback, error: `Enter both dates. Showing the last ${DEFAULT_DAYS} days.` };
  }
  if (from > to) {
    return { range: fallback, error: `The start date is after the end date. Showing the last ${DEFAULT_DAYS} days.` };
  }
  return { range: { from, to }, error: null };
}

function daysIn({ from, to }: DateRange): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1;
}

// ---------------------------------------------------------------- Report

export type TechnicianUtilization = {
  id: Id;
  name: string;
  jobs: number;
  /** Jobs as a fraction of capacity; over 1 when the technician is past the cap. */
  utilization: number;
};

export type AdminReport = {
  totalJobs: number;
  /** Statuses with at least one job. */
  jobsByStatus: Partial<Record<JobStatus, number>>;
  closedJobs: number;
  revenue: Peso;
  commission: Peso;
  /** Null when no job in the range has been rated. */
  averageRating: number | null;
  ratingCount: number;
  repeatCustomers: number;
  customers: number;
  /** Across all listed technicians. Null when there are none. */
  utilization: number | null;
  /** Busiest first. */
  technicians: TechnicianUtilization[];
};

const toCentavos = (amount: number) => Math.round(amount * 100) / 100;

export function getAdminReport(range: DateRange): AdminReport {
  const allJobs: Job[] = mockJobs;
  const jobs = allJobs.filter((job) => job.scheduled_date >= range.from && job.scheduled_date <= range.to);

  const jobsByStatus: AdminReport["jobsByStatus"] = {};
  for (const job of jobs) jobsByStatus[job.status] = (jobsByStatus[job.status] ?? 0) + 1;

  const closed = jobs.filter((job) => job.status === "closed");
  const ratings = SAMPLE_RATINGS.filter((rating) => jobs.some((job) => job.id === rating.job_id));

  const customerIds = [...new Set(jobs.filter((job) => job.status !== "cancelled").map((job) => job.customer_id))];
  const repeat = customerIds.filter(
    (id) =>
      allJobs.filter((job) => job.customer_id === id && job.status !== "cancelled" && job.scheduled_date <= range.to)
        .length >= 2,
  );

  const capacity = (WEEKLY_JOB_CAP * daysIn(range)) / 7;
  const taken = jobs.filter((job) => !NOT_TAKEN.includes(job.status));
  const technicians = mockTechnicians
    .map((technician) => {
      const count = taken.filter((job) => job.technician_id === technician.profile_id).length;
      return {
        id: technician.profile_id,
        name: mockUsers.find((user) => user.id === technician.profile_id)?.full_name ?? "Technician",
        active: technician.status === "active",
        jobs: count,
        utilization: count / capacity,
      };
    })
    // Applicants and suspended technicians have no capacity, but work they did in the range still shows.
    .filter((technician) => technician.active || technician.jobs > 0)
    .sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name))
    .map(({ id, name, jobs: count, utilization }) => ({ id, name, jobs: count, utilization }));

  return {
    totalJobs: jobs.length,
    jobsByStatus,
    closedJobs: closed.length,
    revenue: toCentavos(closed.reduce((sum, job) => sum + job.price_snapshot, 0)),
    commission: toCentavos(
      closed.reduce((sum, job) => sum + toCentavos(job.price_snapshot * job.commission_rate_snapshot), 0),
    ),
    averageRating: ratings.length ? ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length : null,
    ratingCount: ratings.length,
    repeatCustomers: repeat.length,
    customers: customerIds.length,
    utilization: technicians.length
      ? technicians.reduce((sum, technician) => sum + technician.utilization, 0) / technicians.length
      : null,
    technicians,
  };
}
