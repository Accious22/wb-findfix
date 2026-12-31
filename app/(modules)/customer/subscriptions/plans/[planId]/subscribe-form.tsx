"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonClasses, Card, cn, Input } from "@/components/ui";
import {
  intervalLabel,
  type PlanDetail,
  type SubscribableProperty,
  type SubscribeErrors,
  type SubscribeOutcome,
} from "@/lib/subscriptions";
import { formatCurrency, formatDate } from "@/lib/utils";
import { subscribe } from "../../actions";

type Props = { plan: PlanDetail; properties: SubscribableProperty[]; minDate: string; maxDate: string };

export function SubscribeForm({ plan, properties, minDate, maxDate }: Props) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [firstVisit, setFirstVisit] = useState("");
  const [errors, setErrors] = useState<SubscribeErrors>({});
  const [outcome, setOutcome] = useState<SubscribeOutcome | null>(null);
  const [saving, startTransition] = useTransition();

  if (outcome) return <Subscribed outcome={outcome} interval={intervalLabel(plan.visit_interval_days)} />;

  function toggle(id: string) {
    setErrors({});
    setChosen((current) => (current.includes(id) ? current.filter((c) => c !== id) : [...current, id]));
  }

  function submit() {
    setErrors({});
    startTransition(async () => {
      try {
        const result = await subscribe(plan.id, chosen, firstVisit);
        if (result.status === "done") setOutcome(result.outcome);
        else setErrors(result.errors);
      } catch {
        setErrors({ form: "We couldn't send your subscription. Check your connection and try again." });
      }
    });
  }

  const allTaken = properties.length > 0 && properties.every((p) => p.alreadySubscribed);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
    >
      <Card title={plan.name} description={plan.description}>
        <p className="text-sm">
          <span className="text-xl font-semibold tabular-nums">{formatCurrency(plan.price)}</span>{" "}
          <span className="text-gray-500 dark:text-gray-400">
            per property, {intervalLabel(plan.visit_interval_days)} · {plan.serviceName}
          </span>
        </p>
      </Card>

      <fieldset className="flex flex-col gap-2" aria-describedby={errors.properties ? "properties-error" : undefined}>
        <legend className="mb-2 text-sm font-medium">Which properties or units?</legend>
        {properties.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">You have no saved properties yet.</p>
        )}
        {properties.map((property) => (
          <label
            key={property.id}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl border border-gray-300 p-3 text-sm dark:border-gray-700",
              property.alreadySubscribed
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer hover:bg-gray-50 has-checked:border-blue-600 has-checked:bg-blue-50 dark:hover:bg-gray-900 dark:has-checked:bg-blue-950",
            )}
          >
            <input
              type="checkbox"
              name="property"
              value={property.id}
              checked={chosen.includes(property.id)}
              disabled={property.alreadySubscribed}
              onChange={() => toggle(property.id)}
              className="size-5 shrink-0 accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            />
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{property.label}</span>
              <span className="text-gray-600 dark:text-gray-400">
                {property.address}
                {property.alreadySubscribed && " · Already on this plan"}
              </span>
            </span>
          </label>
        ))}
        {errors.properties && (
          <p id="properties-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
            {errors.properties}
          </p>
        )}
      </fieldset>

      <div className="sm:max-w-xs">
        <Input
          type="date"
          name="first-visit"
          label="First visit"
          required
          min={minDate}
          max={maxDate}
          value={firstVisit}
          error={errors.firstVisit}
          hint={`Then ${intervalLabel(plan.visit_interval_days)}.`}
          onChange={(event) => {
            setErrors({});
            setFirstVisit(event.target.value);
          }}
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 dark:border-gray-800">
        <p className="flex items-baseline justify-between gap-3 text-sm">
          <span>
            {chosen.length} {chosen.length === 1 ? "property" : "properties"}, {intervalLabel(plan.visit_interval_days)}
          </span>
          <span className="text-lg font-semibold tabular-nums">{formatCurrency(plan.price * chosen.length)}</span>
        </p>
        {errors.form && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={saving} disabled={properties.length === 0 || allTaken} className="sm:self-end">
          Subscribe
        </Button>
      </div>
    </form>
  );
}

function Subscribed({ outcome, interval }: { outcome: SubscribeOutcome; interval: string }) {
  return (
    <Card>
      <div role="status" className="flex flex-col gap-4 text-sm">
        <h2 className="text-lg font-semibold">You are subscribed to {outcome.planName}</h2>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Properties</dt>
            <dd className="font-medium">{outcome.properties.map((p) => p.label).join(", ")}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">First visit</dt>
            <dd className="font-medium">{formatDate(outcome.firstVisitOn)}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Total</dt>
            <dd className="font-medium">
              {formatCurrency(outcome.total)} {interval}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Sample data: nothing is saved until the subscription tables are connected, so it does not appear in your plans yet.
        </p>
        <Link href="/customer/subscriptions" className={buttonClasses({ variant: "secondary", className: "self-start" })}>
          Back to maintenance plans
        </Link>
      </div>
    </Card>
  );
}
