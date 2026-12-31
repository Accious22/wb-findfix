"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonClasses, cn, useToast } from "@/components/ui";
import type { FeeReason, JobChangeOutcome } from "@/lib/job-changes";
import { formatCurrency } from "@/lib/utils";
import { cancelBooking } from "../actions";
import { ChangeResult, FeeNotice } from "../change-parts";

const REASONS = ["Schedule conflict", "Problem already fixed", "Booked by mistake", "Found another provider", "Other"] as const;

type Props = { jobId: string; fee: number; feeReason: FeeReason; feeMessage: string };

export function CancelForm({ jobId, fee: initialFee, feeReason: initialReason, feeMessage: initialMessage }: Props) {
  const { toast } = useToast();
  const [fee, setFee] = useState(initialFee);
  const [feeReason, setFeeReason] = useState(initialReason);
  const [feeMessage, setFeeMessage] = useState(initialMessage);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<JobChangeOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  if (outcome) return <ChangeResult title="Booking cancelled" jobId={jobId} outcome={outcome} />;

  function confirm() {
    setError("");
    const fullReason = [reason, details.trim()].filter(Boolean).join(": ");
    startTransition(async () => {
      try {
        const result = await cancelBooking(jobId, fullReason, fee);
        if (result.status === "done") {
          setOutcome(result.outcome);
          toast({ title: "Booking cancelled", tone: "success" });
        } else if (result.status === "fee_changed") {
          setFee(result.fee);
          setFeeReason(result.fee > 0 ? "late" : "free");
          setFeeMessage(result.message);
        } else {
          setError(result.message);
        }
      } catch {
        setError("We couldn't cancel your booking. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <FeeNotice fee={fee} feeReason={feeReason} message={feeMessage} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Why are you cancelling? (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(reason === r ? "" : r)}
              className={cn(
                "h-11 rounded-full border px-4 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                reason === r
                  ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                  : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <textarea
          aria-label="More details (optional)"
          rows={2}
          maxLength={200}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="More details (optional)"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-blue-600 sm:text-sm dark:border-gray-700 dark:bg-gray-950"
        />
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
          Keep booking
        </Link>
        <Button variant="danger" loading={pending} onClick={confirm}>
          {fee > 0 ? `Cancel and pay ${formatCurrency(fee)}` : "Cancel booking"}
        </Button>
      </div>
    </div>
  );
}
