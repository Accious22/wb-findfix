import type { Metadata } from "next";
import { Card, StatCard, StatusBadge } from "@/components/ui";
import { getTechnicianDashboard } from "@/lib/dashboard-data";
import { mockUserByRole } from "@/lib/mock-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DashboardHeader } from "../_components/dashboard-header";

export const metadata: Metadata = { title: "Technician" };

export default function TechnicianHome() {
  const user = mockUserByRole.technician;
  const { upcomingJobs, stats } = getTechnicianDashboard(user.id);

  return (
    <>
      <DashboardHeader title={`Hi, ${user.full_name.split(" ")[0]}`} subtitle="Your schedule, offers, and earnings." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Upcoming jobs" value={stats.upcoming} />
        <StatCard label="Completed" value={stats.completed} />
        <StatCard
          label="Earned"
          value={formatCurrency(stats.earned)}
          hint="After commission"
          className="col-span-2 sm:col-span-1"
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Upcoming jobs</h2>
        {upcomingJobs.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No upcoming jobs. New offers will appear here.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {upcomingJobs.map((job) => (
              <Card
                key={job.id}
                title={job.serviceName}
                description={`${formatDate(job.scheduled_date)}, ${job.slot_start} · ${job.areaName}`}
                action={<StatusBadge status={job.status} />}
              >
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {job.customerName} · {job.ticket}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
