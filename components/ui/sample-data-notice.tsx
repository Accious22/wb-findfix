/**
 * Label for any screen that shows data from lib/mock-data.ts (FF-12 acceptance criterion).
 * Remove it when the screen is connected to live data.
 */
export function SampleDataNotice({ className = "" }: { className?: string }) {
  return (
    <p
      role="note"
      className={`inline-flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm text-amber-900 ${className}`}
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-500" />
      Sample data: not real bookings or users.
    </p>
  );
}
