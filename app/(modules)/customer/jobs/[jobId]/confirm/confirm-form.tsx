"use client";

import { useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import { confirmCompletion } from "../completion-actions";
import { CompletionDone } from "../completion-done";
import { RatingFields } from "../rating-fields";

type Props = { jobId: string; technicianName: string };

export function ConfirmForm({ jobId, technicianName }: Props) {
  const [viewed, setViewed] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [savedStars, setSavedStars] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <CompletionDone
        jobId={jobId}
        badge="Confirmed"
        title="Thanks for confirming"
        message={
          savedStars
            ? `You rated ${technicianName} ${savedStars} out of 5. Your warranty starts now.`
            : "Your warranty starts now. You can still rate the technician from the booking."
        }
      />
    );
  }

  function submit() {
    if (!viewed) return setError("Check the before and after photos, then tick the box.");
    setError("");
    startTransition(async () => {
      try {
        const result = await confirmCompletion(jobId, viewed, stars > 0 ? { stars, comment } : null);
        if (result.status === "error") return setError(result.message);
        setSavedStars(result.stars);
        setDone(true);
      } catch {
        setError("We couldn't confirm the job. Please try again.");
      }
    });
  }

  return (
    <Card title={`Rate ${technicianName}`} description="Optional. You can also do this later.">
      <div className="flex flex-col gap-5">
        <RatingFields legend="Your rating" stars={stars} comment={comment} onStars={setStars} onComment={setComment} />

        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600 dark:border-gray-800">
          <input
            type="checkbox"
            checked={viewed}
            onChange={(e) => {
              setViewed(e.target.checked);
              setError("");
            }}
            className="mt-0.5 size-5 shrink-0 accent-blue-600"
          />
          <span>I&apos;ve looked at the before and after photos, and the work is finished.</span>
        </label>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Is something not right? Don&apos;t confirm yet. Contact support first.
        </p>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <Button size="lg" className="sm:self-end" loading={pending} onClick={submit}>
          {stars > 0 ? "Confirm and send rating" : "Confirm completion"}
        </Button>
      </div>
    </Card>
  );
}
