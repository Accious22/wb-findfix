import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses, Card, SampleDataNotice } from "@/components/ui";
import { getPlans, intervalLabel } from "@/lib/subscriptions";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Browse plans" };

export default function PlansPage() {
  const plans = getPlans();

  return (
    <>
      <Link
        href="/customer/subscriptions"
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Maintenance plans
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Browse plans</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Regular maintenance for landlords and offices, at a fixed price per visit period.
          </p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      {plans.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No plans are open right now.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <li key={plan.id} className="flex">
              <Card
                className="w-full"
                title={plan.name}
                description={plan.description}
                footer={
                  <Link
                    href={`/customer/subscriptions/plans/${plan.id}`}
                    aria-label={`Subscribe to ${plan.name}`}
                    className={buttonClasses()}
                  >
                    Subscribe
                  </Link>
                }
              >
                <div className="flex flex-col gap-3 text-sm">
                  <p>
                    <span className="text-xl font-semibold tabular-nums">{formatCurrency(plan.price)}</span>{" "}
                    <span className="text-gray-500 dark:text-gray-400">per property, {intervalLabel(plan.visit_interval_days)}</span>
                  </p>
                  <div>
                    <p className="font-medium">Each visit: {plan.serviceName}</p>
                    <ul className="mt-1 list-disc pl-5 text-gray-600 dark:text-gray-400">
                      {plan.inclusions.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  {plan.exclusions.length > 0 && (
                    <p className="text-gray-500 dark:text-gray-400">Not included: {plan.exclusions.join(", ")}</p>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
