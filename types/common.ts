/** Shared primitive types. */

/** A UUID primary or foreign key. */
export type Id = string;

/** An ISO 8601 timestamp, stored in UTC (BR-09). Displayed in Asia/Manila time. */
export type Timestamp = string;

/** A calendar date in YYYY-MM-DD form, in Asia/Manila time (BR-09). */
export type DateOnly = string;

/** An amount in Philippine pesos. */
export type Peso = number;
