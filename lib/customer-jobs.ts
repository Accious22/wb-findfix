/**
 * Read helpers for a customer's bookings (FF-21, REQ-CUS-04). They read lib/mock-data.ts until
 * the jobs tables land (FF-24). Every function takes the customer's ID and only returns that
 * customer's jobs, the same rule RLS enforces in the database.
 */

import {
  mockAreas,
  mockJobStatusHistory,
  mockJobs,
  mockProperties,
  mockServices,
  mockTiers,
  mockUsers,
} from "@/lib/mock-data";
import type { Id, Job, JobStatus, JobStatusHistory, TierLevel } from "@/types";

export type BookingFilter = "active" | "completed" | "cancelled";

const FILTER_STATUSES: Record<BookingFilter, JobStatus[]> = {
  active: [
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
  ],
  completed: ["confirmed", "closed"],
  cancelled: ["cancelled"],
};

export type CustomerBooking = Job & {
  serviceName: string;
  tierLevel: TierLevel | null;
  technicianName: string | null;
  filter: BookingFilter;
};

export type BookingHistoryEntry = JobStatusHistory & { actorName: string };

export type CustomerBookingDetail = CustomerBooking & {
  address: string;
  areaName: string;
  warrantyDays: number | null;
  history: BookingHistoryEntry[];
};

function filterFor(status: JobStatus): BookingFilter {
  return (Object.keys(FILTER_STATUSES) as BookingFilter[]).find((f) => FILTER_STATUSES[f].includes(status)) ?? "active";
}

function toBooking(job: Job): CustomerBooking {
  const tier = mockTiers.find((t) => t.id === job.service_tier_id);
  return {
    ...job,
    serviceName: mockServices.find((s) => s.id === tier?.service_id)?.name ?? "Service",
    tierLevel: tier?.level ?? null,
    technicianName: mockUsers.find((u) => u.id === job.technician_id)?.full_name ?? null,
    filter: filterFor(job.status),
  };
}

/** The customer's bookings, newest first. */
export function getCustomerBookings(customerId: Id): CustomerBooking[] {
  return mockJobs
    .filter((job) => job.customer_id === customerId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(toBooking);
}

/** One booking with its address and status history, or null if it is not this customer's. */
export function getCustomerBooking(customerId: Id, jobId: Id): CustomerBookingDetail | null {
  const job = mockJobs.find((j) => j.id === jobId && j.customer_id === customerId);
  if (!job) return null;
  const property = mockProperties.find((p) => p.id === job.property_id);
  const tier = mockTiers.find((t) => t.id === job.service_tier_id);
  return {
    ...toBooking(job),
    address: property ? `${property.label}, ${property.address_line}` : "-",
    areaName: mockAreas.find((a) => a.id === property?.area_id)?.name ?? "-",
    warrantyDays: tier?.warranty_days ?? null,
    history: mockJobStatusHistory
      .filter((entry) => entry.job_id === job.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((entry) => ({
        ...entry,
        actorName: entry.actor_id ? (mockUsers.find((u) => u.id === entry.actor_id)?.full_name ?? "Staff") : "FindFIX",
      })),
  };
}
