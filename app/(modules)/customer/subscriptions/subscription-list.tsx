"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, Card, Modal, StatusBadge, useToast, type BadgeTone } from "@/components/ui";
import {
  hasOverdueInvoice,
  intervalLabel,
  nextStatus,
  type SubscriptionChange,
  type SubscriptionDetail,
} from "@/lib/subscriptions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { InvoiceStatus, SubscriptionStatus } from "@/types";
import { changeSubscription } from "./actions";

const STATUS: Record<SubscriptionStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

const INVOICE: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: "Unpaid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
};

const CHANGE: Record<SubscriptionChange, { title: string; confirm: string; done: string; body: string }> = {
  pause: {
    title: "Pause this plan?",
    confirm: "Pause plan",
    done: "Plan paused",
    body: "No new visits are scheduled while it is paused. You can resume at any time. Invoices already issued still need to be paid.",
  },
  resume: {
    title: "Resume this plan?",
    confirm: "Resume plan",
    done: "Plan resumed",
    body: "Visits start being scheduled again.",
  },
  cancel: {
    title: "Cancel this plan?",
    confirm: "Cancel plan",
    done: "Plan cancelled",
    body: "This cannot be undone. Upcoming visits stop, and invoices already issued still need to be paid. To start again, subscribe the property again.",
  },
};

type Pending = { subscription: SubscriptionDetail; change: SubscriptionChange };

export function SubscriptionList({ subscriptions }: { subscriptions: SubscriptionDetail[] }) {
  const { toast } = useToast();
  // Changes stay on this page until the tables land (FF-75), then the list comes from the server.
  const [items, setItems] = useState(subscriptions);
  const [asking, setAsking] = useState<Pending | null>(null);
  const [error, setError] = useState("");
  const [saving, startTransition] = useTransition();

  function ask(subscription: SubscriptionDetail, change: SubscriptionChange) {
    setError("");
    setAsking({ subscription, change });
  }

  function confirm({ subscription, change }: Pending) {
    setError("");
    startTransition(async () => {
      try {
        const result = await changeSubscription(subscription.id, change, subscription.status);
        if (result.status === "error") {
          setError(result.message);
          return;
        }
        setItems((current) => current.map((s) => (s.id === subscription.id ? { ...s, status: result.newStatus } : s)));
        setAsking(null);
        toast({ title: CHANGE[change].done, description: `${subscription.planName}, ${subscription.propertyLabel}`, tone: "success" });
      } catch {
        setError("We couldn't save that change. Check your connection and try again.");
      }
    });
  }

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
        No plans yet.{" "}
        <Link href="/customer/subscriptions/plans" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Browse plans
        </Link>
      </p>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {items.map((subscription) => (
          <li key={subscription.id}>
            <SubscriptionCard subscription={subscription} onAsk={(change) => ask(subscription, change)} />
          </li>
        ))}
      </ul>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Sample data: pausing or cancelling is not saved yet and resets when you reload.
      </p>

      <Modal
        open={asking !== null}
        onClose={() => setAsking(null)}
        title={asking ? CHANGE[asking.change].title : ""}
        description={asking ? `${asking.subscription.planName}, ${asking.subscription.propertyLabel}` : undefined}
        footer={
          asking && (
            <>
              <Button variant="secondary" onClick={() => setAsking(null)}>
                Go back
              </Button>
              <Button
                variant={asking.change === "cancel" ? "danger" : "primary"}
                loading={saving}
                onClick={() => confirm(asking)}
              >
                {CHANGE[asking.change].confirm}
              </Button>
            </>
          )
        }
      >
        {asking && <p className="text-sm text-gray-600 dark:text-gray-400">{CHANGE[asking.change].body}</p>}
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
}

function SubscriptionCard({
  subscription,
  onAsk,
}: {
  subscription: SubscriptionDetail;
  onAsk: (change: SubscriptionChange) => void;
}) {
  const { status, invoices, upcomingVisits } = subscription;
  const changes = (["pause", "resume", "cancel"] as const).filter((change) => nextStatus(status, change) !== null);
  const onHold = status === "active" && hasOverdueInvoice(invoices);

  return (
    <Card
      title={subscription.planName}
      description={`${subscription.propertyLabel} · ${subscription.address}`}
      action={<StatusBadge tone={STATUS[status].tone}>{STATUS[status].label}</StatusBadge>}
      footer={
        changes.length > 0 && (
          <>
            {changes.map((change) => (
              <Button
                key={change}
                variant={change === "cancel" ? "ghost" : "secondary"}
                className={change === "cancel" ? "text-red-600 dark:text-red-400" : undefined}
                aria-label={`${CHANGE[change].confirm}: ${subscription.planName}, ${subscription.propertyLabel}`}
                onClick={() => onAsk(change)}
              >
                {CHANGE[change].confirm}
              </Button>
            ))}
          </>
        )
      }
    >
      <div className="flex flex-col gap-5 text-sm">
        <p className="text-gray-600 dark:text-gray-400">
          {formatCurrency(subscription.price)} {intervalLabel(subscription.visitIntervalDays)} · Started{" "}
          {formatDate(subscription.started_on)}
        </p>

        {onHold && (
          <p
            role="note"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
          >
            An invoice is overdue, so new visits are on hold. They continue once it is paid and verified.
          </p>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          <section className="flex flex-col gap-2">
            <h4 className="font-medium">Upcoming visits</h4>
            <Visits status={status} onHold={onHold} visits={upcomingVisits} />
          </section>

          <section className="flex flex-col gap-2">
            <h4 className="font-medium">Invoices</h4>
            {invoices.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400">No invoices yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
                {invoices.map((invoice) => (
                  <li key={invoice.id} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium tabular-nums">{formatCurrency(invoice.amount)}</span>
                      <span className="text-gray-500 dark:text-gray-400">
                        {formatDate(invoice.period_start)} to {formatDate(invoice.period_end)}
                      </span>
                      {invoice.status !== "paid" && (
                        <span className="text-gray-500 dark:text-gray-400">Due {formatDate(invoice.due_date)}</span>
                      )}
                    </div>
                    <StatusBadge tone={INVOICE[invoice.status].tone}>{INVOICE[invoice.status].label}</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Card>
  );
}

function Visits({
  status,
  onHold,
  visits,
}: {
  status: SubscriptionStatus;
  onHold: boolean;
  visits: SubscriptionDetail["upcomingVisits"];
}) {
  const muted = "text-gray-500 dark:text-gray-400";
  if (status === "cancelled") return <p className={muted}>None. This plan is cancelled.</p>;
  if (status === "paused") return <p className={muted}>None while the plan is paused.</p>;
  if (visits.length === 0) return <p className={muted}>No visits scheduled yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
      {visits.map((visit) => (
        <li key={visit.id} className="flex items-center justify-between gap-3 py-2 first:pt-0">
          <span>{formatDate(visit.due_date)}</span>
          {visit.status === "created" ? (
            <StatusBadge tone="info">Booked</StatusBadge>
          ) : onHold ? (
            <StatusBadge tone="danger">On hold</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">Scheduled</StatusBadge>
          )}
        </li>
      ))}
    </ul>
  );
}
