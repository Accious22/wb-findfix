import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AverageRating, Card, SampleDataNotice, Stars } from "@/components/ui";
import { getActiveTechnicianIds, getTechnicianProfile } from "@/lib/job-completion";
import { formatDate } from "@/lib/utils";

export function generateStaticParams() {
  return getActiveTechnicianIds().map((technicianId) => ({ technicianId }));
}

export async function generateMetadata({ params }: PageProps<"/customer/technicians/[technicianId]">): Promise<Metadata> {
  const { technicianId } = await params;
  return { title: getTechnicianProfile(technicianId)?.name ?? "Technician" };
}

/** What a customer sees about a technician: skills, areas, and the average rating (FF-58). */
export default async function TechnicianProfilePage({ params }: PageProps<"/customer/technicians/[technicianId]">) {
  const { technicianId } = await params;
  const technician = getTechnicianProfile(technicianId);
  if (!technician) notFound();

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{technician.name}</h1>
          <AverageRating {...technician.rating} />
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="About">
          <dl className="grid gap-3 text-sm">
            {technician.bio && <Row label="Bio" value={technician.bio} />}
            <Row
              label="Experience"
              value={`${technician.experienceYears} ${technician.experienceYears === 1 ? "year" : "years"}`}
            />
            <Row label="Services" value={technician.skills.join(", ") || "-"} />
            <Row label="Barangays served" value={technician.areas.join(", ") || "-"} />
          </dl>
        </Card>

        <Card title="Ratings" description="From customers after a finished job. Newest first.">
          {technician.reviews.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No ratings yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
              {technician.reviews.map((review) => (
                <li key={review.id} className="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0">
                  <Stars value={review.stars} />
                  {review.comment && <p className="break-words">{review.comment}</p>}
                  <p className="text-gray-500 dark:text-gray-400">
                    {review.serviceName} · {formatDate(review.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
