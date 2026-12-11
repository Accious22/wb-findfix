import type { Metadata } from "next";
import { StatCard, StatusBadge, Table, type TableColumn } from "@/components/ui";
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
        <h2 className="text-lg font-semibold">Jobs that need a technician</h2>
        <Table
          caption="Jobs that need a technician"
          columns={columns}
          rows={needsAttention}
          rowKey={(job) => job.id}
          emptyMessage="Every job has a technician."
        />
      </section>
    </>
  );
}
