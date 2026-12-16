/** Formatting helpers shared by all modules. */

const php = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function formatCurrency(amount: number): string {
  return php.format(amount);
}

export function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value: string | Date): string {
  return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

// Fixed to Asia/Manila (BR-09) so the server and the browser render the same text, which
// client components need to avoid hydration mismatches.
const manilaDateTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});
const manilaTime = new Intl.DateTimeFormat("en-PH", { timeStyle: "short", timeZone: "Asia/Manila" });
const calendarDay = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** A UTC timestamp as a date and time in Asia/Manila. */
export function formatManilaDateTime(value: string | Date): string {
  return manilaDateTime.format(new Date(value));
}

/** A UTC timestamp as a time of day in Asia/Manila. */
export function formatManilaTime(value: string | Date): string {
  return manilaTime.format(new Date(value));
}

/** A YYYY-MM-DD calendar date (already in Asia/Manila) with its weekday, for example "Tue, Dec 9, 2026". */
export function formatCalendarDay(date: string): string {
  return calendarDay.format(new Date(`${date}T00:00:00Z`));
}
