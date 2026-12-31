/**
 * Completion, proof photos, and ratings (FF-58; REQ-CUS-08, BR-07, SRS v1.1 Section 5 lifecycle).
 * Runs on the screens and again in the server actions. Reads lib/mock-data.ts until the reviews
 * table (FF-64) and proof photos (FF-44, FF-45) land; keep the shapes.
 */

import {
  mockAreas,
  mockCategories,
  mockJobPhotos,
  mockJobs,
  mockReviews,
  mockServices,
  mockTechnicianServiceAreas,
  mockTechnicianSkills,
  mockTechnicians,
  mockTiers,
  mockUsers,
} from "@/lib/mock-data";
import type { Id, Job, JobPhoto, JobStatus, Review, Timestamp } from "@/types";

export const MAX_REVIEW_COMMENT = 500;

export type ProofPhotos = { before: JobPhoto[]; after: JobPhoto[] };

/** The technician's before and after photos for a job, oldest first. */
export function getProofPhotos(jobId: Id): ProofPhotos {
  const photos: JobPhoto[] = mockJobPhotos
    .filter((photo) => photo.job_id === jobId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { before: photos.filter((p) => p.kind === "before"), after: photos.filter((p) => p.kind === "after") };
}

/** The customer's review of a job, or null. A job has at most one. */
export function getJobReview(jobId: Id): Review | null {
  return mockReviews.find((review) => review.job_id === jobId) ?? null;
}

/** Why the customer cannot confirm this job now, or null when they can (Section 5: only from Completed). */
export function confirmBlocker(job: Pick<Job, "id" | "status">): string | null {
  if (job.status === "confirmed" || job.status === "closed") return "You already confirmed this job.";
  if (job.status !== "completed") return "This job is not finished yet. You can confirm it once the technician marks it completed.";
  const { before, after } = getProofPhotos(job.id);
  if (before.length === 0 || after.length === 0) {
    return "The before and after photos are not available yet, so this job cannot be confirmed.";
  }
  return null;
}

/** Statuses in which finished work can still be rated, for example after an automatic confirmation (BR-07). */
const RATEABLE_STATUSES: readonly JobStatus[] = ["confirmed", "closed"];

/** Why the customer cannot rate this job now, or null when they can. */
export function rateBlocker(job: Pick<Job, "id" | "status" | "technician_id">): string | null {
  if (getJobReview(job.id)) return "You already rated this job.";
  if (!RATEABLE_STATUSES.includes(job.status) || !job.technician_id) return "You can rate a job after you confirm it.";
  return null;
}

export type ReviewInput = { stars: number; comment: string };

/** Checks a rating: whole stars from 1 to 5 and an optional comment. */
export function checkReview(
  input: ReviewInput,
): { ok: false; error: string } | { ok: true; stars: number; comment: string | null } {
  if (!Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5) {
    return { ok: false, error: "Choose from 1 to 5 stars." };
  }
  const comment = input.comment.trim();
  if (comment.length > MAX_REVIEW_COMMENT) {
    return { ok: false, error: `Keep the comment under ${MAX_REVIEW_COMMENT} characters.` };
  }
  return { ok: true, stars: input.stars, comment: comment || null };
}

export type RatingSummary = { average: number | null; count: number };

export type TechnicianProfile = {
  id: Id;
  name: string;
  bio: string | null;
  experienceYears: number;
  skills: string[];
  areas: string[];
  rating: RatingSummary;
  /** Newest first. The reviewer's name is left out on purpose (ETH-01). */
  reviews: { id: Id; stars: number; comment: string | null; serviceName: string; createdAt: Timestamp }[];
};

/** A technician's reviews, newest first: reviews joined to jobs, as in the ERD. */
function reviewsOf(technicianId: Id): (Review & { serviceName: string })[] {
  return mockReviews
    .flatMap((review) => {
      const job = mockJobs.find((j) => j.id === review.job_id && j.technician_id === technicianId);
      if (!job) return [];
      const tier = mockTiers.find((t) => t.id === job.service_tier_id);
      return [{ ...review, serviceName: mockServices.find((s) => s.id === tier?.service_id)?.name ?? "Service" }];
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Average stars and how many ratings. The average is null without ratings, never 0. */
export function getTechnicianRating(technicianId: Id): RatingSummary {
  const reviews = reviewsOf(technicianId);
  if (reviews.length === 0) return { average: null, count: 0 };
  return { average: reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length, count: reviews.length };
}

/** Active technicians, the only ones with a public profile. */
export function getActiveTechnicianIds(): Id[] {
  return mockTechnicians.filter((t) => t.status === "active").map((t) => t.profile_id);
}

/**
 * What a customer may see about a technician, or null if there is no active technician with this ID.
 * Phone and email are never included (ETH-01).
 */
export function getTechnicianProfile(technicianId: Id): TechnicianProfile | null {
  const technician = mockTechnicians.find((t) => t.profile_id === technicianId && t.status === "active");
  const user = mockUsers.find((u) => u.id === technicianId);
  if (!technician || !user) return null;
  return {
    id: technicianId,
    name: user.full_name,
    bio: technician.bio,
    experienceYears: technician.experience_years,
    skills: mockTechnicianSkills
      .filter((s) => s.technician_id === technicianId)
      .flatMap((s) => mockCategories.find((c) => c.id === s.category_id)?.name ?? []),
    areas: mockTechnicianServiceAreas
      .filter((a) => a.technician_id === technicianId)
      .flatMap((a) => mockAreas.find((area) => area.id === a.area_id)?.name ?? []),
    rating: getTechnicianRating(technicianId),
    reviews: reviewsOf(technicianId).map((r) => ({
      id: r.id,
      stars: r.stars,
      comment: r.comment,
      serviceName: r.serviceName,
      createdAt: r.created_at,
    })),
  };
}
