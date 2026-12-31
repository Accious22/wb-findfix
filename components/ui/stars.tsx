import { cn } from "./cn";

const STAR_PATH =
  "M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z";

export function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
      className={cn(filled ? "text-amber-500" : "text-gray-400 dark:text-gray-600", className)}
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

/** One review's stars, read out as "4 out of 5 stars". */
export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} filled={n <= value} className="size-4" />
      ))}
    </span>
  );
}

/** A technician's average, for example "★ 4.5 (2 ratings)", or "No ratings yet". */
export function AverageRating({ average, count }: { average: number | null; count: number }) {
  if (average === null) return <span className="text-sm text-gray-500 dark:text-gray-400">No ratings yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <StarIcon filled className="size-4" />
      <span className="font-semibold tabular-nums">
        {average.toFixed(1)}
        <span className="sr-only"> out of 5 stars</span>
      </span>
      <span className="text-gray-500 dark:text-gray-400">
        ({count} {count === 1 ? "rating" : "ratings"})
      </span>
    </span>
  );
}
