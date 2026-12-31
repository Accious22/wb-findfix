import Form from "next/form";
import Link from "next/link";
import { Button, cn, Input } from "@/components/ui";
import { lastDays, RANGE_PRESETS, type DateRange } from "@/lib/admin-reports";
import type { DateOnly } from "@/types";

/** Presets and a custom range. The range lives in the URL, so a view can be bookmarked or shared. */
export function DateRangeFilter({ range, today, error }: { range: DateRange; today: DateOnly; error: string | null }) {
  return (
    <section aria-label="Date range" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((days) => {
          const preset = lastDays(days, today);
          const current = preset.from === range.from && preset.to === range.to;
          return (
            <Link
              key={days}
              href={`/admin?from=${preset.from}&to=${preset.to}`}
              scroll={false}
              aria-current={current ? "true" : undefined}
              className={cn(
                "inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                current
                  ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                  : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
              )}
            >
              Last {days} days
            </Link>
          );
        })}
      </div>
      {/* The key resets the inputs when a preset changes the range. */}
      <Form
        key={`${range.from}_${range.to}`}
        action="/admin"
        scroll={false}
        className="grid grid-cols-2 items-end gap-3 sm:flex sm:max-w-lg"
      >
        <Input type="date" name="from" label="From" required defaultValue={range.from} />
        <Input type="date" name="to" label="To" required defaultValue={range.to} />
        <Button type="submit" variant="secondary" className="col-span-2 shrink-0">
          Apply
        </Button>
      </Form>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}
