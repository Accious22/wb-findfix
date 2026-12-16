import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses, Card, StatCard, StatusBadge, Table, type TableColumn } from "@/components/ui";
import { getCoordinatorDashboard, type JobSummary } from "@/lib/dashboard-data";
import { mockUserByRole } from "@/lib/mock-data";
import { formatDate } from "@/lib/utils";
import { DashboardHeader } from "../_components/dashboard-header";

export const metadata: Metadata = { title: "Coordinator" };

const columns: TableColumn<JobSummary>[] = [
  { key: "ticket", header: "Ticket" },
  { key: "serviceName", header: "Service" },
  { key: "areaName", header: "Barangay" },
  { key: "scheduled_date", header: "Schedule", render: (job) => `${formatDate(job.scheduled_date)}, ${job.slot_start}` },
  { key: "status", header: "Status", render: (job) => <StatusBadge status={job.status} /> },
];

export default function CoordinatorHome() {
  const user = mockUserByRole.coordinator;
  const { needsAttention, stats } = getCoordinatorDashboard();

  return (
    <>
      <DashboardHeader title={`Hi, ${user.full_name.split(" ")[0]}`} subtitle="Dispatch, vetting, and payment checks at a glance." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Escalated" value={stats.escalated} hint="Need manual assignment" />
        <StatCard label="Unassigned" value={stats.unassigned} />
        <StatCard label="In the field" value={stats.inField} />
        <StatCard label="Technicians to vet" value={stats.pendingTechnicians} />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Jobs that need a technician</h2>
          <Link href="/coordinator/dispatch" className={buttonClasses({ variant: "secondary", className: "shrink-0 whitespace-nowrap" })}>
            Open dispatch
          </Link>
        </div>
        {/* Cards on phones, where a five-column table would scroll sideways; the table from md up. */}
        <ul className="flex flex-col gap-3 md:hidden">
          {needsAttention.length === 0 ? (
            <li className="text-sm text-gray-500 dark:text-gray-400">Every job has a technician.</li>
          ) : (
            needsAttention.map((job) => (
              <li key={job.id}>
                <Card
                  title={job.serviceName}
                  description={`${job.ticket} · ${job.areaName}`}
                  action={<StatusBadge status={job.status} />}
                >
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {formatDate(job.scheduled_date)}, {job.slot_start}
                  </p>
                </Card>
              </li>
            ))
          )}
        </ul>
        <div className="hidden md:block">
          <Table
            caption="Jobs that need a technician"
            columns={columns}
            rows={needsAttention}
            rowKey={(job) => job.id}
            emptyMessage="Every job has a technician."
          />
        </div>
      </section>
    </>
  );
}
