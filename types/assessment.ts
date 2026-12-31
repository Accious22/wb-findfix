/**
 * AI assessment types (REQ-AI-02; ERD v1 ai_assessments). This is the JSON the AI route
 * (POST /api/ai/assess, FF-62) returns to the booking screen.
 */

import type { TierLevel } from "./catalog";
import type { Id } from "./common";

export interface AiAssessment {
  suspected_category_id: Id | null;
  likely_issue: string | null;
  suggested_tier: TierLevel | null;
  /** 0 to 1. */
  confidence: number | null;
  /** REQ-AI-05: possible danger, for example exposed wiring, a gas smell, or active flooding. */
  safety_flag: boolean;
  follow_up_questions: string[];
}
