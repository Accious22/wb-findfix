import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses, SampleDataNotice } from "@/components/ui";
import { currentSubscriberId, getSubscriptions } from "@/lib/subscriptions";
import { SubscriptionList } from "./subscription-list";

export const metadata: Metadata = { title: "Maintenance plans" };

export default function SubscriptionsPage() {
  const subscriptions = getSubscriptions(currentSubscriberId());

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Maintenance plans</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Scheduled visits and invoices for your properties.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SampleDataNotice />
          <Link
            href="/customer/subscriptions/plans"
            className={buttonClasses({ className: "shrink-0 whitespace-nowrap" })}
          >
            Browse plans
          </Link>
        </div>
      </div>
      <SubscriptionList subscriptions={subscriptions} />
    </>
  );
}
