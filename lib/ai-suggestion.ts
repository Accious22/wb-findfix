/**
 * AI tier suggestion while booking (FF-60; REQ-AI-01, REQ-AI-03, REQ-AI-05, BR-08).
 * The suggestion is advice: it never sets the price and never blocks a booking.
 */

import { TIER_LABEL } from "@/lib/catalog-data";
import type { AiAssessment, Id, Service, ServiceTier, TierLevel } from "@/types";

export const MAX_PROBLEM_DESCRIPTION = 500;

/** Below this the suggestion is not shown and the customer chooses alone (REQ-AI-04). */
export const MIN_CONFIDENCE = 0.6;

/** The server stops waiting for the provider after 20 seconds (PER-03); this adds upload time. */
const REQUEST_TIMEOUT_MS = 30_000;

export type AssessmentResult =
  | { status: "ok"; assessment: AiAssessment; sample: boolean }
  | { status: "unavailable"; message: string };

const FALLBACK = "Choose an option below. You can book as usual.";

/**
 * Sends the photos and description to the AI route as multipart fields: `photos` (1 to 3) and
 * `description`. The customer's name, phone, and address are not sent (ETH-03). Until FF-62 builds
 * the route it answers 501, and a labeled sample suggestion is shown instead.
 */
export async function requestAssessment(photos: Blob[], description: string): Promise<AssessmentResult> {
  const body = new FormData();
  photos.forEach((photo, index) => body.append("photos", photo, `photo-${index + 1}.jpg`));
  body.set("description", description);
  try {
    const response = await fetch("/api/ai/assess", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 501) return { status: "ok", assessment: sampleAssessment(description), sample: true };
    if (response.status === 503) return { status: "unavailable", message: `Photo suggestions are turned off right now. ${FALLBACK}` };
    if (response.status === 429) {
      return { status: "unavailable", message: `You've used today's photo suggestions. ${FALLBACK}` };
    }
    const assessment = response.ok ? readAssessment(await response.json()) : null;
    if (assessment) return { status: "ok", assessment, sample: false };
  } catch {
    // Network error, timeout, or an unreadable answer: fall through to manual selection.
  }
  return { status: "unavailable", message: `We couldn't get a suggestion. ${FALLBACK}` };
}

/** Checks the route's JSON before the screen uses it. Returns null if it is not an assessment. */
export function readAssessment(value: unknown): AiAssessment | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.safety_flag !== "boolean") return null;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const tier = text(data.suggested_tier);
  return {
    suspected_category_id: text(data.suspected_category_id),
    likely_issue: text(data.likely_issue),
    suggested_tier: tier !== null && tier in TIER_LABEL ? (tier as TierLevel) : null,
    confidence: typeof data.confidence === "number" ? data.confidence : null,
    safety_flag: data.safety_flag,
    follow_up_questions: Array.isArray(data.follow_up_questions)
      ? data.follow_up_questions.filter((q): q is string => typeof q === "string").slice(0, 3)
      : [],
  };
}

export type TierSuggestion = { service: Service; tier: ServiceTier };

/**
 * The catalog option that matches an assessment, or null when the AI is unsure or the catalog has
 * no such option. The price always comes from this catalog tier, never from the AI (REQ-AI-03).
 */
export function matchSuggestion(
  assessment: AiAssessment,
  services: Service[],
  tiers: ServiceTier[],
  selectedServiceId: Id,
): TierSuggestion | null {
  if ((assessment.confidence ?? 0) < MIN_CONFIDENCE) return null;
  const inCategory = services.filter((s) => s.category_id === assessment.suspected_category_id);
  // Prefer the service the customer already chose when it is in the suspected category.
  const candidates = [...inCategory].sort(
    (a, b) => Number(b.id === selectedServiceId) - Number(a.id === selectedServiceId),
  );
  for (const service of candidates) {
    const tier = tiers.find((t) => t.service_id === service.id && t.level === assessment.suggested_tier);
    if (tier) return { service, tier };
  }
  return null;
}

const SAMPLE_CATEGORIES: { id: Id; words: RegExp; issue: string }[] = [
  { id: "cat-electrical", words: /outlet|socket|switch|wir(e|ing)|spark|breaker/i, issue: "A worn or loose outlet or switch" },
  { id: "cat-plumbing", words: /leak|drip|faucet|pipe|toilet|sink|flood|clog/i, issue: "A leaking pipe or fitting" },
  { id: "cat-aircon", words: /aircon|air con|cooling|not cold/i, issue: "A dirty filter or coil" },
  { id: "cat-computer", words: /laptop|computer|desktop|boot|blue screen/i, issue: "A software or startup problem" },
];
const SAMPLE_DANGER = /spark|smoke|burn|gas|flood|exposed wir|shock/i;

/** Stand-in for the AI until FF-62: looks for a few English words. It does not look at the photos. */
export function sampleAssessment(description: string): AiAssessment {
  const match = SAMPLE_CATEGORIES.find((c) => c.words.test(description));
  return {
    suspected_category_id: match?.id ?? null,
    likely_issue: match?.issue ?? null,
    suggested_tier: match ? "standard" : null,
    confidence: match ? 0.8 : 0.3,
    safety_flag: SAMPLE_DANGER.test(description),
    follow_up_questions: match ? ["When did the problem start?"] : [],
  };
}
