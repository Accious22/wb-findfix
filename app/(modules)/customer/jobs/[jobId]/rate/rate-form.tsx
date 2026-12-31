"use client";

import { useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import { rateJob } from "../completion-actions";
import { CompletionDone } from "../completion-done";
import { RatingFields } from "../rating-fields";

type Props = { jobId: string; technicianName: string };

export function RateForm({ jobId, technicianName }: Props) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <CompletionDone
        jobId={jobId}
        badge="Rating sent"
        title="Thanks for your rating"
        message={`You rated ${technicianName} ${stars} out of 5.`}
      />
    );
  }

  function submit() {
    if (stars === 0) return setError("Choose from 1 to 5 stars.");
    setError("");
    startTransition(async () => {
      try {
        const result = await rateJob(jobId, { stars, comment });
        if (result.status === "error") return setError(result.message);
        setDone(true);
      } catch {
        setError("We couldn't send your rating. Please try again.");
      }
    });
  }

  return (
    <Card>
      <div className="flex flex-col gap-5">
        <RatingFields
          legend={`How was ${technicianName}?`}
          stars={stars}
          comment={comment}
          onStars={(value) => {
            setStars(value);
            setError("");
          }}
          onComment={setComment}
        />
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <Button size="lg" className="sm:self-end" loading={pending} onClick={submit}>
          Send rating
        </Button>
      </div>
    </Card>
  );
}
