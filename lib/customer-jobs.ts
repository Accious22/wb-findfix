import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import type { Id, Job, JobStatus, JobStatusHistory, TierLevel } from "@/types";

/**
 * Read helpers for a customer's bookings (FF-21, FF-23; REQ-CUS-04). They read Supabase as the
 * signed-in user: RLS returns only the customer's own jobs, and every query also filters on
 * the customer's ID. Each function returns null when the read fails, so an outage never looks
 * like "no bookings".
 */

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

/**
 * What a customer may see of a job. The commission snapshot and the technician's id stay on
 * the server (ETH-02); the list is sent to a Client Component.
 */
export type CustomerBooking = Omit<Job, "commission_rate_snapshot" | "technician_id"> & {
  serviceName: string;
  tierLevel: TierLevel | null;
  /**
   * Customers can't read technician profiles yet, so only whether one is assigned is known.
   * The technician's name and photo come with the job tracker (REQ-CUS-05, Sprint 4).
   */
  technicianAssigned: boolean;
  filter: BookingFilter;
};

export type BookingHistoryEntry = JobStatusHistory & { actorName: string };

export type CustomerBookingDetail = CustomerBooking & {
  address: string;
  areaName: string;
  warrantyDays: number | null;
  history: BookingHistoryEntry[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const JOB_COLUMNS =
  "id, ticket, customer_id, property_id, service_tier_id, technician_id, status, scheduled_date, slot_start, slot_end, price_snapshot, is_urgent, needs_review, description, warranty_expires_at, created_at, updated_at";

type JobRow = Omit<Job, "price_snapshot" | "commission_rate_snapshot"> & {
  price_snapshot: number | string;
  service_tiers: { level: TierLevel; warranty_days: number; services: { name: string } | null } | null;
};

type DetailRow = JobRow & {
  properties: { label: string; address_line: string; service_areas: { name: string } | null } | null;
  job_status_history: JobStatusHistory[];
};

function filterFor(status: JobStatus): BookingFilter {
  return (Object.keys(FILTER_STATUSES) as BookingFilter[]).find((f) => FILTER_STATUSES[f].includes(status)) ?? "active";
}

function toBooking(row: JobRow): CustomerBooking {
  const { service_tiers: tier, technician_id: technicianId, ...job } = row;
  return {
    ...job,
    // Postgres returns numeric as text and time as HH:MM:SS.
    price_snapshot: Number(job.price_snapshot),
    slot_start: job.slot_start.slice(0, 5),
    slot_end: job.slot_end.slice(0, 5),
    serviceName: tier?.services?.name ?? "Service",
    tierLevel: tier?.level ?? null,
    technicianAssigned: technicianId !== null,
    filter: filterFor(job.status),
  };
}

/** The customer's bookings, newest first, or null if they could not be read. */
export async function getCustomerBookings(customerId: Id): Promise<CustomerBooking[] | null> {
  // The Supabase client reads the clock (token expiry); io() keeps that out of the static shell.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select(`${JOB_COLUMNS}, service_tiers(level, warranty_days, services(name))`)
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .overrideTypes<JobRow[], { merge: false }>();
  if (error || !data) {
    console.error("customer jobs read failed", error?.code ?? "no data");
    return null;
  }
  return data.map(toBooking);
}

/**
 * One booking with its address and status history. "missing" covers both a job that does not
 * exist and another customer's job, so the page shows the same 404 for both (REQ-CUS-04 privacy).
 */
export const getCustomerBooking = cache(async (customerId: Id, jobId: Id): Promise<CustomerBookingDetail | "missing" | null> => {
  if (!UUID.test(jobId)) return "missing";
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select(
      `${JOB_COLUMNS}, service_tiers(level, warranty_days, services(name)), properties(label, address_line, service_areas(name)), job_status_history(id, job_id, from_status, to_status, actor_id, note, created_at)`,
    )
    .eq("id", jobId)
    .eq("customer_id", customerId)
    .overrideTypes<DetailRow[], { merge: false }>();
  if (error || !data) {
    console.error("customer job read failed", error?.code ?? "no data");
    return null;
  }
  const row = data[0];
  if (!row) return "missing";
  const { properties: property, job_status_history: history, ...jobRow } = row;
  return {
    ...toBooking(jobRow),
    address: property ? `${property.label}, ${property.address_line}` : "-",
    areaName: property?.service_areas?.name ?? "-",
    warrantyDays: row.service_tiers?.warranty_days ?? null,
    history: [...history]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((entry) => ({
        ...entry,
        // Customers can read only their own profile, so other actors are shown as FindFIX.
        actorName: entry.actor_id === customerId ? "You" : "FindFIX",
      })),
  };
});
