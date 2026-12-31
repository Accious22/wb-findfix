import Link from "next/link";
import { buttonClasses, Card, Stars } from "@/components/ui";
import type { CustomerBookingDetail } from "@/lib/customer-jobs";
import { confirmBlocker, getJobReview, getProofPhotos, rateBlocker } from "@/lib/job-completion";
import { ProofPhotoGrid } from "./completion-parts";

/** Booking detail section: confirm finished work, rate it, or see the photos and rating given (FF-58). */
export function CompletionCard({ booking }: { booking: CustomerBookingDetail }) {
  if (booking.status === "completed") {
    const blocker = confirmBlocker(booking);
    return (
      <Card title="The work is done" description={blocker ?? "Check the before and after photos, then confirm the job."}>
        {!blocker && (
          <Link href={`/customer/jobs/${booking.id}/confirm`} className={buttonClasses()}>
            Review and confirm
          </Link>
        )}
      </Card>
    );
  }

  if (booking.status !== "confirmed" && booking.status !== "closed") return null;
  const photos = getProofPhotos(booking.id);
  const review = getJobReview(booking.id);
  const canRate = rateBlocker(booking) === null;
  const hasPhotos = photos.before.length > 0 || photos.after.length > 0;
  if (!hasPhotos && !review && !canRate) return null;

  return (
    <Card title="Finished work">
      <div className="flex flex-col gap-4">
        {hasPhotos && <ProofPhotoGrid photos={photos} />}
        {review && (
          <div className="flex flex-col gap-1 text-sm">
            <p className="text-gray-500 dark:text-gray-400">Your rating</p>
            <Stars value={review.stars} />
            {review.comment && <p className="break-words">{review.comment}</p>}
          </div>
        )}
        {canRate && (
          <Link href={`/customer/jobs/${booking.id}/rate`} className={buttonClasses({ className: "sm:self-start" })}>
            Rate {booking.technicianName ?? "your technician"}
          </Link>
        )}
      </div>
    </Card>
  );
}
