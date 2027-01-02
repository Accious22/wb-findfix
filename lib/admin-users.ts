import type { Role } from "@/types";

/**
 * Rules for Admin user management (FF-85; REQ-ADM-01, REQ-ADM-02, SEC-05). Shared by the
 * server actions and the page; every rule is checked again on the server.
 */

export const ROLES: readonly Role[] = ["customer", "technician", "coordinator", "admin"];
/** REQ-AUTH-01 / FF-85: the Admin creates staff accounts. Technicians join through vetting (FF-35). */
export const CREATABLE_ROLES: readonly Role[] = ["coordinator", "admin"];
/** The list shows at most this many rows; a search narrows it. */
export const USER_LIST_LIMIT = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
export const isRole = (value: unknown): value is Role => typeof value === "string" && (ROLES as string[]).includes(value);

/**
 * A search term safe to put in a PostgREST or() filter: letters, digits, spaces, and
 * @ . - + ' only (commas and parentheses would change the filter), at most 80 characters.
 */
export function cleanSearch(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[^\p{L}\p{N}@.\-+' ]/gu, "").trim().slice(0, 80);
}

export type NewAccountInput = { fullName: string; email: string; role: Role };
export type NewAccountErrors = Partial<Record<"fullName" | "email" | "role", string>>;

export function validateNewAccount(fullName: string, email: string, role: string): NewAccountErrors {
  const errors: NewAccountErrors = {};
  if (fullName.length < 1 || fullName.length > 120) errors.fullName = "Enter the full name (up to 120 characters).";
  if (!EMAIL.test(email) || email.length > 254) errors.email = "Enter a valid email address.";
  if (!(CREATABLE_ROLES as string[]).includes(role)) errors.role = "Choose Coordinator or Admin.";
  return errors;
}
