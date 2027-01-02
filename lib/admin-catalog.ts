/**
 * Input rules for the Admin catalog and service area screens (FF-22; REQ-ADM-03, REQ-ADM-07,
 * BR-01, BR-02, BR-03, SEC-05). The database (migration 0002) checks the same limits again.
 * No path aliases here, so a Node script can load this file directly for tests.
 */

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Parsed<T> => ({ ok: true, value });
const fail = (error: string): Parsed<never> => ({ ok: false, error });

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export const TIER_LEVELS = ["basic", "standard", "complex"] as const;
export type TierLevelInput = (typeof TIER_LEVELS)[number];

/** Default warranty days by level when the Admin leaves the field blank (BR-03). */
export const DEFAULT_WARRANTY_DAYS: Record<TierLevelInput, number> = { basic: 7, standard: 14, complex: 30 };

const text = (raw: unknown) => (typeof raw === "string" ? raw.trim() : "");

/** A required name: 1 to max characters after trimming. */
export function parseName(raw: unknown, max: number, label = "Name"): Parsed<string> {
  const value = text(raw).replace(/\s+/g, " ");
  if (value.length < 1) return fail(`${label} is required.`);
  if (value.length > max) return fail(`${label} must be ${max} characters or fewer.`);
  return ok(value);
}

/** An optional description, up to 1000 characters (0002). */
export function parseDescription(raw: unknown): Parsed<string> {
  const value = text(raw);
  if (value.length > 1000) return fail("Description must be 1000 characters or fewer.");
  return ok(value);
}

/**
 * Commission typed as a percent (BR-02): "18" or "18.5" → 0.18 or 0.185. Blank → null, which
 * means the default rate in app_settings applies. 0 to below 100, at most 2 decimals (numeric(5,4)).
 */
export function parseCommissionPercent(raw: unknown): Parsed<number | null> {
  const value = text(raw).replace(/%$/, "").trim();
  if (value === "") return ok(null);
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(value)) return fail("Enter a percent from 0 to 99.99, or leave it blank for the default.");
  return ok(Math.round(Number(value) * 100) / 10000);
}

/** A tier price in pesos (BR-01): above 0, at most 2 decimals, below 100,000,000 (numeric(10,2)). */
export function parsePrice(raw: unknown): Parsed<number> {
  const value = text(raw).replace(/,/g, "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(value) || Number(value) <= 0) return fail("Enter a price above 0, like 650 or 650.50.");
  return ok(Number(value));
}

/** Warranty days (BR-03): blank → null (the level's default is applied), else 1 to 365. */
export function parseWarrantyDays(raw: unknown): Parsed<number | null> {
  const value = text(raw);
  if (value === "") return ok(null);
  if (!/^\d{1,3}$/.test(value) || Number(value) < 1 || Number(value) > 365) return fail("Warranty must be 1 to 365 days, or blank for the default.");
  return ok(Number(value));
}

/** One line per item; blank lines dropped; at most 20 lines of 200 characters (display text). */
export function parseLines(raw: unknown, label: string): Parsed<string[]> {
  const lines = text(raw)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 20) return fail(`${label}: at most 20 lines.`);
  if (lines.some((line) => line.length > 200)) return fail(`${label}: each line must be 200 characters or fewer.`);
  return ok(lines);
}

export const isTierLevel = (value: unknown): value is TierLevelInput =>
  typeof value === "string" && (TIER_LEVELS as readonly string[]).includes(value);

/** Friendly text for the Postgres errors these screens can hit. */
export function databaseMessage(code: string | undefined, fallback: string): string {
  switch (code) {
    case "23505":
      return "One with that name already exists here. Use a different name.";
    case "23503":
      return "It is still in use, so it can't be removed. Deactivate it instead.";
    case "23514":
      return "A value is outside the allowed range. Check the fields and try again.";
    case "42501":
      return "Only an active Admin can change the catalog.";
    default:
      return fallback;
  }
}
