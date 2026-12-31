"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, JOB_STATUSES, jobStatusLabel, Select, StatusBadge } from "@/components/ui";
import type { PropertyWithJobs } from "@/lib/properties";
import { formatCurrency, formatDate } from "@/lib/utils";

const ALL = "all";

export function PropertyList({ properties }: { properties: PropertyWithJobs[] }) {
  const [propertyId, setPropertyId] = useState(ALL);
  const [status, setStatus] = useState(ALL);

  if (properties.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
        No saved properties yet.
      </p>
    );
  }

  // Only statuses the owner's jobs have, in lifecycle order, so no option leads to an empty page.
  const statuses = JOB_STATUSES.filter((s) => properties.some((p) => p.jobs.some((job) => job.status === s)));
  const filtered = propertyId !== ALL || status !== ALL;
  const shown = properties
    .filter((p) => propertyId === ALL || p.id === propertyId)
    .map((p) => ({ ...p, shownJobs: p.jobs.filter((job) => status === ALL || job.status === status) }));
  const jobCount = shown.reduce((sum, p) => sum + p.shownJobs.length, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          name="property"
          label="Property"
          value={propertyId}
          onChange={(event) => setPropertyId(event.target.value)}
          options={[{ value: ALL, label: "All properties" }, ...properties.map((p) => ({ value: p.id, label: p.label }))]}
        />
        <Select
          name="status"
          label="Job status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[{ value: ALL, label: "All statuses" }, ...statuses.map((s) => ({ value: s, label: jobStatusLabel[s] }))]}
        />
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-gray-500 dark:text-gray-400">
          {jobCount} {jobCount === 1 ? "job" : "jobs"} at {shown.length} {shown.length === 1 ? "property" : "properties"}
        </p>
        {filtered && (
          <Button
            variant="ghost"
            onClick={() => {
              setPropertyId(ALL);
              setStatus(ALL);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      <ul className="flex flex-col gap-4">
        {shown.map((property) => (
          <li key={property.id}>
            <Card title={property.label} description={property.address}>
              <div className="flex flex-col gap-3 text-sm">
                {property.activePlans.length > 0 && (
                  <p className="text-gray-600 dark:text-gray-400">
                    Maintenance plan:{" "}
                    <Link
                      href="/customer/subscriptions"
                      className="inline-flex min-h-11 items-center font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
                    >
                      {property.activePlans.join(", ")}
                    </Link>
                  </p>
                )}
                <h4 className="font-medium">Job history</h4>
                {property.shownJobs.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">
                    {property.jobs.length === 0 ? "No jobs at this property yet." : "No jobs with this status."}
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
                    {property.shownJobs.map((job) => (
                      <li key={job.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium">{job.serviceName}</span>
                          <StatusBadge status={job.status} />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400">
                          {job.ticket} · {formatDate(job.scheduledDate)}, {job.slotStart}–{job.slotEnd}
                        </p>
                        <p className="text-gray-500 dark:text-gray-400">
                          {formatCurrency(job.price)} · Technician: {job.technicianName ?? "not assigned"}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
