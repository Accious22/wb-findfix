/**
 * Quality types (ERD v1, Quality group; REQ-CUS-08).
 */

import type { Id, Timestamp } from "./common";

/** reviews: one rating per job, by its customer (FF-64). The technician is reached through the job. */
export interface Review {
  id: Id;
  job_id: Id;
  /** 1 to 5. */
  stars: number;
  comment: string | null;
  created_at: Timestamp;
}
