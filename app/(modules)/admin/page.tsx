import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, JOB_STATUSES, StatCard, StatusBadge, Table, type TableColumn } from "@/components/ui";
import { getAdminReport, parseRange, WEEKLY_JOB_CAP, type TechnicianUtilization } from "@/lib/admin-reports";
import { getCurrentUser } from "@/lib/auth";
import { getAdminDashboard } from "@/lib/dashboard-data";
import { manilaToday } from "@/lib/dates";
import { ROLE_LABEL } from "@/lib/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { UserWithRole } from "@/types";
import { DashboardHeader } from "../_components/dashboard-header";
import { DateRangeFilter } from "./date-range-filter";

export const metadata: Metadata = { title: "Admin" };

const columns: TableColumn<UserWithRole>[] = [
  { key: "full_name", header: "Name" },
  { key: "email", header: "Email" },
  { key: "role", header: "Role", render: (user) => ROLE_LABEL[user.role] },
  { key: "created_at", header: "Joined", render: (user) => formatDate(user.created_at) },
  {
    key: "is_active",
    header: "Status",
    render: (user) =>
      user.is_active ? <StatusBadge tone="success">Active</StatusBadge> : <StatusBadge tone="neutral">Inactive</StatusBadge>,
  },
];

const percent = new Intl.NumberFormat("en-PH", { style: "percent", maximumFractionDigits: 1 });

const technicianColumns: TableColumn<TechnicianUtilization>[] = [
  { key: "name", header: "Technician" },
  { key: "jobs", header: "Jobs", align: "right" },
  { key: "utilization", header: "Utilization", align: "right", render: (row) => percent.format(row.utilization) },
];

type SearchParams = PageProps<"/admin">["searchParams"];

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <DashboardHeader title="Dashboard" subtitle="Business performance, users, and catalog." />
      {/* Everything below depends on who is signed in and on the dates in the URL. */}
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}>
        <AdminOnlyDashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminOnlyDashboard({ searchParams }: { searchParams: SearchParams }) {
  // proxy.ts already routes other roles away. Checked again here so these numbers are never
  // rendered for anyone but an Admin (REQ-ADM-02).
  // If Supabase cannot be reached, nobody counts as an Admin.
  const user = await getCurrentUser().catch(() => null);
  if (user?.role !== "admin") redirect("/login");

  const { from, to } = await searchParams;
  const today = manilaToday();
  const { range, error } = parseRange(from, to, today);
  const report = getAdminReport(range);
  const { recentUsers, usersByRole, stats } = getAdminDashboard();

  return (
    <>
      <DateRangeFilter range={range} today={today} error={error} />

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Performance</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Jobs scheduled from {formatDate(range.from)} to {formatDate(range.to)}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatCard
            label="Revenue"
            value={formatCurrency(report.revenue)}
            hint={`${report.closedJobs} closed ${report.closedJobs === 1 ? "job" : "jobs"}`}
          />
          <StatCard label="Commission" value={formatCurrency(report.commission)} hint="From closed jobs" />
          <StatCard label="Jobs" value={report.totalJobs} hint="All statuses" />
          <StatCard
            label="Average rating"
            value={report.averageRating === null ? "-" : `${report.averageRating.toFixed(1)} / 5`}
            hint={report.ratingCount === 0 ? "No ratings yet" : `${report.ratingCount} ${report.ratingCount === 1 ? "rating" : "ratings"}`}
          />
          <StatCard
            label="Repeat customers"
            value={report.repeatCustomers}
            hint={`Of ${report.customers} ${report.customers === 1 ? "customer" : "customers"}, with 2 or more jobs`}
          />
          <StatCard
            label="Technician utilization"
            value={report.utilization === null ? "-" : percent.format(report.utilization)}
            hint={`Jobs taken out of ${WEEKLY_JOB_CAP} a week each`}
          />
        </div>

        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
          <Card title="Jobs by status">
            {report.totalJobs === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No jobs in this range.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
                {JOB_STATUSES.filter((status) => report.jobsByStatus[status]).map((status) => (
                  <li key={status} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <StatusBadge status={status} />
                    <span className="font-medium tabular-nums">{report.jobsByStatus[status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Technicians">
            <Table
              caption="Technician utilization"
              columns={technicianColumns}
              rows={report.technicians}
              rowKey={(row) => row.id}
              emptyMessage="No active technicians."
            />
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Platform</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatCard
            label="Users"
            value={stats.users}
            hint={`${usersByRole.customer} customers · ${usersByRole.technician} technicians`}
          />
          <StatCard label="Categories" value={stats.categories} />
          <StatCard label="Active services" value={stats.activeServices} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Newest users</h2>
        <Table caption="Newest users" columns={columns} rows={recentUsers} rowKey={(row) => row.id} />
      </section>
    </>
  );
}
