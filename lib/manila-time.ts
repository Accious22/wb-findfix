// Fixed to Asia/Manila (BR-09), so the server and any browser render the same text.
const manilaDateTime = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });

/** A UTC timestamp as a date and time in Asia/Manila, for example "Dec 10, 2026, 10:40 AM". */
export function formatManilaDateTime(value: string): string {
  return manilaDateTime.format(new Date(value));
}
