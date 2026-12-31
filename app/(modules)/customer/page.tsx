import type { Metadata } from "next";
import { Button, Card, StatCard, StatusBadge } from "@/components/ui";
import { getCustomerDashboard } from "@/lib/dashboard-data";
import { mockUserByRole } from "@/lib/mock-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DashboardHeader } from "../_components/dashboard-header";
import { LandlordLinks } from "./_components/landlord-links";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerHome() {
  const user = mockUserByRole.customer;
  const { activeJobs, stats } = getCustomerDashboard(user.id);

  return (
    <>
      <DashboardHeader
        title={`Hi, ${user.full_name.split(" ")[0]}`}
        subtitle="Track your bookings and book trusted home services."
      />
      <Button size="lg" disabled className="sm:self-start">
        + New booking (coming soon)
      </Button>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Active jobs" value={stats.active} />
        <StatCard label="Completed" value={stats.completed} />
        <StatCard label="Properties" value={stats.properties} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your active jobs</h2>
        {activeJobs.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No active jobs. Book a service to get started.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {activeJobs.map((job) => (
              <Card
                key={job.id}
                title={job.serviceName}
                description={`${formatDate(job.scheduled_date)}, ${job.slot_start} · Technician: ${job.technicianName ?? "finding one"}`}
                action={
                  // A completed job waits for the customer to confirm the work, so say that instead of "Completed".
                  job.status === "completed" ? (
                    <StatusBadge tone="warning">Awaiting your confirmation</StatusBadge>
                  ) : (
                    <StatusBadge status={job.status} />
                  )
                }
              >
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {job.ticket} · {formatCurrency(job.price_snapshot)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <LandlordLinks />
    </>
  );
}
