/** The signed-in user's name (from sm up) and initials, shown at the top right of the app shell. */
export function UserBadge({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className="hidden text-sm text-gray-500 sm:inline dark:text-gray-400">{name}</span>
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200"
      >
        {initials(name)}
      </span>
    </span>
  );
}

/** Placeholder with the same size, while the user's name loads. */
export function UserBadgeSkeleton() {
  return <span aria-hidden="true" className="size-9 animate-pulse rounded-full bg-slate-200 dark:bg-gray-800" />;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
