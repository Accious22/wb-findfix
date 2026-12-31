"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonClasses, cn, useToast } from "@/components/ui";
import type { FeeReason, JobChangeOutcome, RescheduleSlot } from "@/lib/job-changes";
import { formatCurrency } from "@/lib/utils";
import { rescheduleBooking } from "../actions";
import { ChangeResult, FeeNotice } from "../change-parts";

type Props = {
  jobId: string;
  hasTechnician: boolean;
  slots: RescheduleSlot[];
  fee: number;
  feeReason: FeeReason;
  feeMessage: string;
};

const dayFormat = new Intl.DateTimeFormat("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
function formatDay(date: string): string {
  return dayFormat.format(new Date(`${date}T00:00:00Z`));
}

export function RescheduleForm({ jobId, hasTechnician, slots: initialSlots, fee: initialFee, feeReason: initialReason, feeMessage: initialMessage }: Props) {
  const { toast } = useToast();
  const [slots, setSlots] = useState(initialSlots);
  const [fee, setFee] = useState(initialFee);
  const [feeReason, setFeeReason] = useState(initialReason);
  const [feeMessage, setFeeMessage] = useState(initialMessage);
  const [date, setDate] = useState("");
  const [slotStart, setSlotStart] = useState("");
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<JobChangeOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  if (outcome) return <ChangeResult title="Booking rescheduled" jobId={jobId} outcome={outcome} />;

  // Only dates and times from the valid list are shown (REQ-CUS-07): no free technician, no slot.
  const dates = [...new Set(slots.map((s) => s.date))];
  const daySlots = slots.filter((s) => s.date === date);
  const chosen = slots.find((s) => s.date === date && s.slotStart === slotStart);

  function confirm() {
    if (!chosen) {
      setError("Pick a new date and time.");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const result = await rescheduleBooking(jobId, chosen.date, chosen.slotStart, fee);
        if (result.status === "done") {
          setOutcome(result.outcome);
          toast({ title: "Booking rescheduled", tone: "success" });
        } else if (result.status === "fee_changed") {
          setFee(result.fee);
          setFeeReason(result.fee > 0 ? "late" : "free");
          setFeeMessage(result.message);
        } else {
          // The slot was taken meanwhile: drop it so it cannot be picked again.
          setSlots((current) => current.filter((s) => s !== chosen));
          setSlotStart("");
          setError(result.message);
        }
      } catch {
        setError("We couldn't reschedule your booking. Check your connection and try again.");
      }
    });
  }

  if (slots.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">
        No other time has a technician free in the next two weeks. Keep your current time, or check back soon.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <FeeNotice fee={fee} feeReason={feeReason} message={feeMessage} />

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">New date</p>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="New date">
          {dates.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={date === d}
              onClick={() => {
                setDate(d);
                setSlotStart("");
              }}
              className={chip(date === d)}
            >
              {formatDay(d)}
            </button>
          ))}
        </div>
      </div>

      {date && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">New time</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="New time">
            {daySlots.map((s) => (
              <button key={s.slotStart} type="button" aria-pressed={slotStart === s.slotStart} onClick={() => setSlotStart(s.slotStart)} className={chip(slotStart === s.slotStart)}>
                {s.slotStart}–{s.slotEnd}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Only times with a technician free are shown.</p>
        </div>
      )}

      {chosen && hasTechnician && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {chosen.keepsTechnician
            ? "Your technician is free at this time and keeps the job."
            : "Your technician is not free at this time, so we will match a new one."}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
          Keep current time
        </Link>
        <Button loading={pending} disabled={!chosen} onClick={confirm}>
          {fee > 0 ? `Reschedule and pay ${formatCurrency(fee)}` : "Confirm new time"}
        </Button>
      </div>
    </div>
  );
}

function chip(selected: boolean): string {
  return cn(
    "h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
    selected
      ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
      : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
  );
}
