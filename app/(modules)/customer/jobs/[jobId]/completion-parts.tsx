import Image from "next/image";
import Link from "next/link";
import { buttonClasses, Card, SampleDataNotice } from "@/components/ui";
import type { ProofPhotos } from "@/lib/job-completion";
import type { JobPhoto } from "@/types";

/** Pieces shared by the confirm and rate screens and the booking detail (FF-58). */

export function CompletionHeader({ title, jobId, detail }: { title: string; jobId: string; detail: string }) {
  return (
    <>
      <Link
        href={`/customer/jobs/${jobId}`}
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Back to booking
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{detail}</p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
    </>
  );
}

/** The technician's before and after photos, side by side from sm up. */
export function ProofPhotoGrid({ photos }: { photos: ProofPhotos }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PhotoColumn label="Before" photos={photos.before} />
      <PhotoColumn label="After" photos={photos.after} />
    </div>
  );
}

function PhotoColumn({ label, photos }: { label: string; photos: JobPhoto[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-medium">{label}</h4>
      {photos.map((photo, index) => (
        <a
          key={photo.id}
          href={photo.storage_path}
          target="_blank"
          rel="noreferrer"
          className="overflow-hidden rounded-xl border border-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-800"
        >
          {/* Private-bucket photos are served through signed URLs (SEC-07), so skip the image optimizer. */}
          <Image
            src={photo.storage_path}
            alt={`${label} photo ${index + 1} of ${photos.length}, opens full size in a new tab`}
            width={640}
            height={480}
            unoptimized
            className="aspect-[4/3] h-auto w-full object-cover"
          />
        </a>
      ))}
    </div>
  );
}

export function NotAvailable({ jobId, reason }: { jobId: string; reason: string }) {
  return (
    <Card>
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">{reason}</p>
        <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
          Back to booking
        </Link>
      </div>
    </Card>
  );
}
