import type { Metadata } from "next";
import { StatCard, StatusBadge, Table, type TableColumn } from "@/components/ui";
import { getAdminDashboard } from "@/lib/dashboard-data";
import { mockUserByRole } from "@/lib/mock-data";
import { ROLE_LABEL } from "@/lib/navigation";
import { formatDate } from "@/lib/utils";
import type { UserWithRole } from "@/types";
import { DashboardHeader } from "../_components/dashboard-header";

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

export default function AdminHome() {
  const user = mockUserByRole.admin;
  const { recentUsers, usersByRole, stats } = getAdminDashboard();

  return (
    <>
      <DashboardHeader title={`Hi, ${user.full_name.split(" ")[0]}`} subtitle="Users, catalog, and platform settings." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Users"
          value={stats.users}
          hint={`${usersByRole.customer} customers · ${usersByRole.technician} technicians`}
        />
        <StatCard label="Categories" value={stats.categories} />
        <StatCard label="Active services" value={stats.activeServices} />
        <StatCard label="Jobs" value={stats.jobs} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Newest users</h2>
        <Table caption="Newest users" columns={columns} rows={recentUsers} rowKey={(row) => row.id} />
      </section>
    </>
  );
}
