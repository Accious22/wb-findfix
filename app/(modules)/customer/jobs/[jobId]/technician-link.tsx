import Link from "next/link";
import { AverageRating } from "@/components/ui";
import { getTechnicianProfile } from "@/lib/job-completion";
import type { Id } from "@/types";

/** The assigned technician's name and average rating, linked to their profile (FF-58). */
export function TechnicianLink({ id, name }: { id: Id | null; name: string | null }) {
  if (!id || !name) return "Finding a technician";
  const profile = getTechnicianProfile(id);
  if (!profile) return name;
  return (
    <span className="flex flex-wrap items-center gap-x-3">
      <Link
        href={`/customer/technicians/${id}`}
        className="inline-flex min-h-11 items-center rounded-lg text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        {name}
      </Link>
      <AverageRating {...profile.rating} />
    </span>
  );
}
