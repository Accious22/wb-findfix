import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, SampleDataNotice } from "@/components/ui";
import { manilaToday } from "@/lib/dates";
import {
  canSubscribe,
  currentSubscriberId,
  firstVisitRange,
  getPlan,
  getPlans,
  getSubscribableProperties,
} from "@/lib/subscriptions";
import { SubscribeForm } from "./subscribe-form";

export function generateStaticParams() {
  return getPlans().map((plan) => ({ planId: plan.id }));
}

export const metadata: Metadata = { title: "Subscribe" };

export default function SubscribePage({ params }: PageProps<"/customer/subscriptions/plans/[planId]">) {
  return (
    <>
      <Link
        href="/customer/subscriptions/plans"
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Browse plans
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Subscribe to a plan</h1>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      {/* The first-visit dates depend on today, so this part renders per request. */}
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}>
        <SubscribeScreen params={params} />
      </Suspense>
    </>
  );
}

async function SubscribeScreen({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  await connection();
  const plan = getPlan(planId);
  if (!plan) notFound();
  const customerId = currentSubscriberId();

  if (!canSubscribe(customerId)) {
    return (
      <Card>
        <p className="text-sm">Maintenance plans are for landlord and office accounts.</p>
      </Card>
    );
  }
  const { min, max } = firstVisitRange(plan, manilaToday());
  return (
    <SubscribeForm plan={plan} properties={getSubscribableProperties(customerId, plan.id)} minDate={min} maxDate={max} />
  );
}
