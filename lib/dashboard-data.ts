/**
 * Read helpers for the role dashboards (FF-10). They read lib/mock-data.ts for now;
 * swap the bodies for Supabase queries when the backend issues land, and keep the shapes.
 */

import {
  mockAreas,
  mockCategories,
  mockJobs,
  mockProperties,
  mockServices,
  mockTechnicians,
  mockTiers,
  mockUsers,
} from "@/lib/mock-data";
import type { Id, Job, JobStatus, Role } from "@/types";

/** A job with the names a screen shows next to it. */
export type JobSummary = Job & {
  serviceName: string;
  customerName: string;
  technicianName: string | null;
  areaName: string;
};

const ACTIVE: JobStatus[] = [
  "requested",
  "awaiting_assignment",
  "escalated",
  "assigned",
  "en_route",
  "arrived",
  "in_progress",
  "pending_change_approval",
  "completed",
  "disputed",
  "warranty",
];
const NEEDS_DISPATCH: JobStatus[] = ["requested", "awaiting_assignment", "escalated"];
const IN_FIELD: JobStatus[] = ["assigned", "en_route", "arrived", "in_progress", "pending_change_approval"];

function userName(id: Id | null): string | null {
  if (!id) return null;
  return mockUsers.find((user) => user.id === id)?.full_name ?? null;
}

function summarize(job: Job): JobSummary {
  const tier = mockTiers.find((t) => t.id === job.service_tier_id);
  const service = mockServices.find((s) => s.id === tier?.service_id);
  const property = mockProperties.find((p) => p.id === job.property_id);
  const area = mockAreas.find((a) => a.id === property?.area_id);
  return {
    ...job,
    serviceName: service?.name ?? "Service",
    customerName: userName(job.customer_id) ?? "Customer",
    technicianName: userName(job.technician_id),
    areaName: area?.name ?? "-",
  };
}

function bySchedule(a: Job, b: Job): number {
  return `${a.scheduled_date} ${a.slot_start}`.localeCompare(`${b.scheduled_date} ${b.slot_start}`);
}

export function getCustomerDashboard(customerId: Id) {
  const jobs = mockJobs.filter((job) => job.customer_id === customerId).map(summarize);
  const active = jobs.filter((job) => ACTIVE.includes(job.status)).sort(bySchedule);
  return {
    activeJobs: active,
    stats: {
      active: active.length,
      // Completed jobs still wait for the customer to confirm, so they count as active above.
      completed: jobs.filter((job) => ["confirmed", "closed"].includes(job.status)).length,
      properties: mockProperties.filter((p) => p.customer_id === customerId).length,
    },
  };
}

export function getTechnicianDashboard(technicianId: Id) {
  const jobs = mockJobs.filter((job) => job.technician_id === technicianId).map(summarize);
  const upcoming = jobs.filter((job) => IN_FIELD.includes(job.status)).sort(bySchedule);
  const done = jobs.filter((job) => ["completed", "confirmed", "closed"].includes(job.status));
  return {
    upcomingJobs: upcoming,
    stats: {
      upcoming: upcoming.length,
      completed: done.length,
      earned: done.reduce((sum, job) => sum + job.price_snapshot * (1 - job.commission_rate_snapshot), 0),
    },
  };
}

export function getCoordinatorDashboard() {
  const jobs = mockJobs.map(summarize);
  return {
    needsAttention: jobs.filter((job) => NEEDS_DISPATCH.includes(job.status)).sort(bySchedule),
    stats: {
      escalated: jobs.filter((job) => job.status === "escalated").length,
      unassigned: jobs.filter((job) => NEEDS_DISPATCH.includes(job.status)).length,
      inField: jobs.filter((job) => IN_FIELD.includes(job.status)).length,
      pendingTechnicians: mockTechnicians.filter((t) => t.status === "pending").length,
    },
  };
}

export function getAdminDashboard() {
  const usersByRole = mockUsers.reduce<Record<Role, number>>(
    (counts, user) => ({ ...counts, [user.role]: counts[user.role] + 1 }),
    { customer: 0, technician: 0, coordinator: 0, admin: 0 },
  );
  return {
    recentUsers: [...mockUsers].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    usersByRole,
    stats: {
      users: mockUsers.length,
      categories: mockCategories.length,
      activeServices: mockServices.filter((s) => s.is_active).length,
      jobs: mockJobs.length,
    },
  };
}
