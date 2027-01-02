import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses, Card, StatCard, StatusBadge } from "@/components/ui";
import { getCustomerBookings } from "@/lib/customer-jobs";
import { createClient } from "@/lib/supabase-server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DashboardHeader } from "../_components/dashboard-header";
import { LoadError, requireCustomer } from "./_components/customer-user";

export const metadata: Metadata = { title: "Customer" };

/** The customer's home (FF-10, FF-23): live bookings and saved addresses. */
export default function CustomerHome() {
  return (
    <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}>
      <CustomerDashboard />
    </Suspense>
  );
}

async function CustomerDashboard() {
  const user = await requireCustomer("/customer");
  const supabase = await createClient();
  const [bookings, { count: properties }] = await Promise.all([
    getCustomerBookings(user.id),
    supabase.from("properties").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
  ]);
  const active = (bookings ?? [])
    .filter((b) => b.filter === "active")
    .sort((a, b) => `${a.scheduled_date} ${a.slot_start}`.localeCompare(`${b.scheduled_date} ${b.slot_start}`));

  return (
    <>
      <DashboardHeader
        title={`Hi, ${user.full_name.split(" ")[0] || "there"}`}
        subtitle="Track your bookings and book trusted home services."
        sample={false}
      />
      <Link href="/customer/book" className={buttonClasses({ size: "lg", className: "sm:self-start" })}>
        + New booking
      </Link>

      {!bookings ? (
        <LoadError what="Your bookings" />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {/* Completed jobs still wait for the customer to confirm, so they count as active. */}
            <StatCard label="Active jobs" value={active.length} />
            <StatCard label="Completed" value={bookings.filter((b) => b.filter === "completed").length} />
            <StatCard label="Properties" value={properties ?? 0} />
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Your active jobs</h2>
            {active.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No active jobs. Book a service to get started.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {active.map((job) => (
                  <Link
                    key={job.id}
                    href={`/customer/jobs/${job.id}`}
                    className="rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Card
                      title={job.serviceName}
                      description={`${formatDate(job.scheduled_date)}, ${job.slot_start} · ${job.technicianAssigned ? "Technician assigned" : "Finding a technician"}`}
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
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
