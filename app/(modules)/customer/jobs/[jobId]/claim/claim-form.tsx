"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonClasses, Card, StatusBadge } from "@/components/ui";
import { PhotoPicker, type PickedPhoto } from "@/components/ui/photo-picker";
import { CLAIM_STATUS, claimDescriptionError, MAX_CLAIM_DESCRIPTION } from "@/lib/warranty";
import { submitClaim, type ClaimField, type ClaimResult } from "./actions";

export function ClaimForm({ jobId }: { jobId: string }) {
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [error, setError] = useState<{ field: ClaimField; message: string } | null>(null);
  const [submitted, setSubmitted] = useState<Extract<ClaimResult, { status: "submitted" }> | null>(null);
  const [pending, startTransition] = useTransition();

  if (submitted) {
    const open = CLAIM_STATUS.open;
    return (
      <Card>
        <div role="status" className="flex flex-col items-start gap-4 text-sm">
          <StatusBadge tone={open.tone}>{open.label}</StatusBadge>
          <h2 className="text-xl font-semibold">Claim sent</h2>
          <p className="break-words">{submitted.description}</p>
          <p className="text-gray-600 dark:text-gray-400">
            {submitted.photoCount > 0 &&
              `${submitted.photoCount} ${submitted.photoCount === 1 ? "photo" : "photos"} attached. `}
            A coordinator will review it. If it is covered, the rework is at no extra charge. The status shows on your
            booking.
          </p>
          <p className="text-amber-700 dark:text-amber-400">
            Sample only: this isn&apos;t saved yet. Saving comes with the claims table (FF-64, FF-65).
          </p>
          <Link href={`/customer/jobs/${jobId}`} className={buttonClasses()}>
            Back to booking
          </Link>
        </div>
      </Card>
    );
  }

  function submit() {
    const problem = claimDescriptionError(description);
    if (problem) return setError({ field: "description", message: problem });
    setError(null);
    const data = new FormData();
    data.set("description", description);
    photos.forEach((photo, index) => data.append("photos", photo.file, `photo-${index + 1}.jpg`));
    startTransition(async () => {
      try {
        const result = await submitClaim(jobId, data);
        if (result.status === "error") setError(result);
        else setSubmitted(result);
      } catch {
        setError({ field: "form", message: "We couldn't send your claim. Please try again." });
      }
    });
  }

  const descriptionError = error?.field === "description" ? error.message : "";

  return (
    <Card title="What went wrong?">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="claim-description" className="text-sm font-medium">
            Describe the problem
          </label>
          <textarea
            id="claim-description"
            rows={5}
            maxLength={MAX_CLAIM_DESCRIPTION}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setError(null);
            }}
            aria-invalid={descriptionError ? true : undefined}
            aria-describedby={descriptionError ? "claim-description-error" : undefined}
            placeholder="What is happening, and when did it start?"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-blue-600 sm:text-sm dark:border-gray-700 dark:bg-gray-950"
          />
          {descriptionError && (
            <p id="claim-description-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
              {descriptionError}
            </p>
          )}
        </div>

        <PhotoPicker label="Photos (optional)" photos={photos} onChange={setPhotos} disabled={pending} />

        {error && error.field !== "description" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error.message}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
            Cancel
          </Link>
          <Button loading={pending} onClick={submit}>
            Send claim
          </Button>
        </div>
      </div>
    </Card>
  );
}
