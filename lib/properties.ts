/**
 * Read helper for the landlord multi-property view (FF-70, REQ-CUS-11). It reads lib/mock-data.ts
 * until the properties and jobs tables land (FF-24). It takes the customer's ID and returns only
 * that customer's properties and jobs, the same rule RLS will enforce.
 */

import { mockAreas, mockJobs, mockProperties, mockServices, mockTiers, mockUsers } from "@/lib/mock-data";
import { getSubscriptions } from "@/lib/subscriptions";
import type { DateOnly, Id, JobStatus, Peso } from "@/types";

export type PropertyJob = {
  id: Id;
  ticket: string;
  serviceName: string;
  status: JobStatus;
  scheduledDate: DateOnly;
  slotStart: string;
  slotEnd: string;
  price: Peso;
  technicianName: string | null;
};

export type PropertyWithJobs = {
  id: Id;
  label: string;
  address: string;
  /** Names of the active maintenance plans on this property (FF-69). */
  activePlans: string[];
  /** Latest schedule first. */
  jobs: PropertyJob[];
};

export function getPropertiesWithJobs(customerId: Id): PropertyWithJobs[] {
  const subscriptions = getSubscriptions(customerId);
  return mockProperties
    .filter((property) => property.customer_id === customerId)
    .map((property) => {
      const area = mockAreas.find((a) => a.id === property.area_id);
      return {
        id: property.id,
        label: property.label,
        address: area ? `${property.address_line}, ${area.name}` : property.address_line,
        activePlans: subscriptions
          .filter((s) => s.property_id === property.id && s.status === "active")
          .map((s) => s.planName),
        jobs: mockJobs
          // The customer check repeats the property filter on purpose: a job is never shown to
          // anyone but the customer who booked it.
          .filter((job) => job.property_id === property.id && job.customer_id === customerId)
          .sort((a, b) =>
            `${b.scheduled_date} ${b.slot_start}`.localeCompare(`${a.scheduled_date} ${a.slot_start}`),
          )
          .map((job) => {
            const tier = mockTiers.find((t) => t.id === job.service_tier_id);
            return {
              id: job.id,
              ticket: job.ticket,
              serviceName: mockServices.find((s) => s.id === tier?.service_id)?.name ?? "Service",
              status: job.status,
              scheduledDate: job.scheduled_date,
              slotStart: job.slot_start,
              slotEnd: job.slot_end,
              price: job.price_snapshot,
              technicianName: mockUsers.find((u) => u.id === job.technician_id)?.full_name ?? null,
            };
          }),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}
