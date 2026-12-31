"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonClasses, Modal, StatusBadge, useToast } from "@/components/ui";
import type { ChangeOrderDecision, DecisionOutcome } from "@/lib/change-orders";
import { formatCurrency, formatManilaDateTime } from "@/lib/utils";
import { decideChangeOrder } from "./actions";

type Props = { jobId: string; orderId: string; amount: number; currentTotal: number };

/** Approve or reject one extra charge. Work stays paused until the customer does (REQ-CUS-06). */
export function DecisionForm({ jobId, orderId, amount, currentTotal }: Props) {
  const { toast } = useToast();
  const [choice, setChoice] = useState<ChangeOrderDecision>("approved");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<DecisionOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  if (outcome) return <Decided jobId={jobId} outcome={outcome} />;

  const approving = choice === "approved";

  function ask(decision: ChangeOrderDecision) {
    setError("");
    setChoice(decision);
    setConfirming(true);
  }

  function confirm() {
    startTransition(async () => {
      try {
        const result = await decideChangeOrder(jobId, orderId, choice, amount);
        if (result.status === "done") {
          setOutcome(result.outcome);
          toast({ title: approving ? "Extra charge approved" : "Extra charge rejected", tone: "success" });
        } else {
          setError(result.message);
        }
      } catch {
        setError("We could not send your decision. Check your connection and try again.");
      }
      setConfirming(false);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
        Work is paused until you decide. If you reject, your technician continues with the original work and your total stays{" "}
        {formatCurrency(currentTotal)}.
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button fullWidth onClick={() => ask("approved")}>
          Approve {formatCurrency(amount)}
        </Button>
        <Button fullWidth variant="secondary" onClick={() => ask("rejected")}>
          Reject
        </Button>
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title={approving ? "Approve this extra charge?" : "Reject this extra charge?"}
        description={
          approving
            ? `Your total becomes ${formatCurrency(currentTotal + amount)}. You cannot change this later.`
            : `The extra work will not be done and your total stays ${formatCurrency(currentTotal)}. You cannot change this later.`
        }
        footer={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setConfirming(false)}>
              Go back
            </Button>
            <Button variant={approving ? "primary" : "danger"} loading={pending} onClick={confirm}>
              {approving ? `Yes, approve ${formatCurrency(amount)}` : "Yes, reject"}
            </Button>
          </>
        }
      />
    </div>
  );
}

function Decided({ jobId, outcome }: { jobId: string; outcome: DecisionOutcome }) {
  const approved = outcome.order.status === "approved";
  return (
    <div className="flex flex-col gap-4 border-t border-gray-200 pt-4 text-sm dark:border-gray-800">
      <div role="status" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">{approved ? "You approved this charge" : "You rejected this charge"}</h2>
          <StatusBadge status={outcome.jobStatus} />
        </div>
        <dl className="flex flex-col gap-2">
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600 dark:text-gray-400">Decided on</dt>
            <dd className="text-right font-medium">
              {outcome.order.decided_at && (
                <time dateTime={outcome.order.decided_at}>{formatManilaDateTime(outcome.order.decided_at)}</time>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600 dark:text-gray-400">Your total</dt>
            <dd className="font-medium tabular-nums">{formatCurrency(outcome.total)}</dd>
          </div>
        </dl>
        <p>Your technician can continue the work.</p>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Sample data: your decision is not saved until the change orders table is connected, so the booking still shows the charge as
        waiting.
      </p>
      <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary", className: "self-start" })}>
        Back to booking
      </Link>
    </div>
  );
}
