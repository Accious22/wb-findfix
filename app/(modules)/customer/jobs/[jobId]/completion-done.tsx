import Link from "next/link";
import { buttonClasses, Card, StatusBadge } from "@/components/ui";

/** Result shown in place of the form after confirming or rating (FF-58). */
export function CompletionDone({
  jobId,
  title,
  badge,
  message,
}: {
  jobId: string;
  title: string;
  badge: string;
  message: string;
}) {
  return (
    <Card>
      <div role="status" className="flex flex-col items-start gap-4">
        <StatusBadge tone="success">{badge}</StatusBadge>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Sample only: this isn&apos;t saved yet. Saving comes with the jobs and reviews tables (FF-24, FF-64).
        </p>
        <Link href={`/customer/jobs/${jobId}`} className={buttonClasses()}>
          Back to booking
        </Link>
      </div>
    </Card>
  );
}
