/** Formatting helpers shared by all modules. Dates show in Asia/Manila time wherever they render (BR-09). */

const php = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function formatCurrency(amount: number): string {
  return php.format(amount);
}

export function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Manila" });
}

export function formatDateTime(value: string | Date): string {
  return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });
}
