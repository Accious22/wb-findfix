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
