"use client";

import { useRef, useState } from "react";
import { Button, StatusBadge } from "@/components/ui";
import { PhotoPicker, type PickedPhoto } from "@/components/ui/photo-picker";
import {
  matchSuggestion,
  MAX_PROBLEM_DESCRIPTION,
  requestAssessment,
  type AssessmentResult,
} from "@/lib/ai-suggestion";
import { TIER_LABEL } from "@/lib/catalog-data";
import { formatCurrency } from "@/lib/utils";
import type { Service, ServiceTier } from "@/types";

type Props = {
  services: Service[];
  tiers: ServiceTier[];
  serviceId: string;
  tierId: string;
  onAccept: (serviceId: string, tierId: string) => void;
  /** Called with each new assessment's safety flag and the description it was based on. */
  onAssessed: (safetyFlag: boolean, description: string) => void;
};

/** Optional photos and description that give an advisory price option (FF-60). */
export function PhotoSuggestion({ services, tiers, serviceId, tierId, onAccept, onAssessed }: Props) {
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [description, setDescription] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [overridden, setOverridden] = useState(false);
  const [pending, setPending] = useState(false);
  // Answers can arrive after the customer changed the photos or text. Only the latest request counts.
  const request = useRef(0);

  function inputChanged() {
    request.current += 1;
    setPending(false);
    setResult(null);
    setError("");
  }

  async function assess() {
    if (photos.length === 0) return setError("Add at least one photo.");
    if (!consent) return setError("Tick the box to agree before we send your photos.");
    const current = ++request.current;
    setError("");
    setResult(null);
    setOverridden(false);
    setPending(true);
    const answer = await requestAssessment(
      photos.map((p) => p.file),
      description.trim(),
    );
    if (current !== request.current) return;
    setPending(false);
    setResult(answer);
    if (answer.status === "ok") onAssessed(answer.assessment.safety_flag, description.trim());
  }

  const suggestion = result?.status === "ok" ? matchSuggestion(result.assessment, services, tiers, serviceId) : null;
  const accepted = suggestion !== null && tierId === suggestion.tier.id;

  return (
    <details className="group rounded-xl border border-gray-200 dark:border-gray-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl p-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span className="font-medium">Not sure which option to choose?</span>
          <span className="text-gray-500 dark:text-gray-400">Get a suggestion from photos (optional)</span>
        </span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>

      <div className="flex flex-col gap-4 border-t border-gray-200 p-3 dark:border-gray-800">
        <PhotoPicker
          label="Photos of the problem"
          photos={photos}
          onChange={(next) => {
            setPhotos(next);
            inputChanged();
          }}
        />

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Describe the problem (optional)</span>
          <textarea
            name="problem"
            rows={2}
            maxLength={MAX_PROBLEM_DESCRIPTION}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              inputChanged();
            }}
            placeholder="The kitchen faucet keeps dripping…"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-blue-600 sm:text-sm dark:border-gray-700 dark:bg-gray-950"
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Leave out names, phone numbers, and addresses.
          </span>
        </label>

        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              setError("");
            }}
            className="mt-0.5 size-5 shrink-0 accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          />
          <span>
            I agree that FindFIX sends these photos and this description to its AI provider (Google Gemini) to suggest an
            option. Avoid showing people, documents, or screens with private information.
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <Button variant="secondary" loading={pending} onClick={assess} className="sm:self-start">
          {pending ? "Checking your photos" : "Get a suggestion"}
        </Button>

        <div aria-live="polite" className="flex flex-col gap-3 text-sm empty:hidden">
          {result?.status === "unavailable" && <p>{result.message}</p>}
          {result?.status === "ok" && (
            <>
              {result.sample && (
                <p className="text-amber-700 dark:text-amber-400">
                  Sample suggestion: the AI isn&apos;t connected yet (FF-62). Your photos were not analyzed.
                </p>
              )}
              {suggestion ? (
                <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-900 dark:bg-blue-950">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="info">Suggestion, not a diagnosis</StatusBadge>
                    {accepted && <StatusBadge tone="success">Selected</StatusBadge>}
                  </div>
                  {result.assessment.likely_issue && <p>It could be: {result.assessment.likely_issue}</p>}
                  <p>
                    Suggested option:{" "}
                    <span className="font-semibold">
                      {suggestion.service.name}, {TIER_LABEL[suggestion.tier.level]}
                    </span>{" "}
                    at {formatCurrency(suggestion.tier.price)}, the fixed catalog price.
                  </p>
                  {result.assessment.follow_up_questions.length > 0 && (
                    <div>
                      <p>Helpful to mention in your notes:</p>
                      <ul className="list-disc pl-5">
                        {result.assessment.follow_up_questions.map((question) => (
                          <li key={question}>{question}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!accepted &&
                    (overridden ? (
                      <p>No problem. Choose the option you want below.</p>
                    ) : (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button onClick={() => onAccept(suggestion.service.id, suggestion.tier.id)}>
                          Use this suggestion
                        </Button>
                        <Button variant="secondary" onClick={() => setOverridden(true)}>
                          I&apos;ll choose myself
                        </Button>
                      </div>
                    ))}
                </div>
              ) : (
                <p>The photos and description aren&apos;t clear enough for a suggestion. Choose an option below.</p>
              )}
            </>
          )}
        </div>
      </div>
    </details>
  );
}

/** Shown when an assessment raises the safety flag (REQ-AI-05). */
export function SafetyWarning() {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100"
    >
      <p className="font-semibold">This may be dangerous. Stay safe first.</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>Keep people and pets away, and don&apos;t touch exposed wires or wet outlets.</li>
        <li>If you smell gas, don&apos;t use switches or flames. Go outside right away.</li>
        <li>If you can reach them safely, turn off the breaker or the main water valve.</li>
        <li>
          In an emergency, call{" "}
          <a href="tel:911" className="font-semibold underline focus-visible:outline-2 focus-visible:outline-red-600">
            911
          </a>
          . Don&apos;t wait for a technician.
        </li>
      </ul>
      <p>Your booking will be marked Urgent.</p>
    </div>
  );
}
