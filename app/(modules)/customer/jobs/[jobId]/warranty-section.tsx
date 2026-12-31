import Link from "next/link";
import { connection } from "next/server";
import { buttonClasses, Card, StatusBadge } from "@/components/ui";
import type { CustomerBookingDetail } from "@/lib/customer-jobs";
import { CLAIM_STATUS, claimBlocker, formatManila, getJobClaims, getWarranty, type CustomerClaim } from "@/lib/warranty";

/**
 * Booking detail section: the warranty expiry, the customer's claims, and the way to file one
 * (FF-59). It depends on the current time, so render it inside <Suspense>.
 */
export async function WarrantySection({ booking }: { booking: CustomerBookingDetail }) {
  await connection();
  const now = new Date();
  const warranty = getWarranty(booking, now);
  if (warranty.state === "none") return null;
  const claims = getJobClaims(booking.id);
  const canClaim = claimBlocker(booking, now) === null;

  return (
    <Card
      title="Warranty"
      action={
        warranty.state === "active" ? (
          <StatusBadge tone="success">Active</StatusBadge>
        ) : warranty.state === "expired" ? (
          <StatusBadge tone="neutral">Expired</StatusBadge>
        ) : null
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        {warranty.state === "not_started" ? (
          <p>Your {warranty.days}-day warranty starts when you confirm the finished work.</p>
        ) : (
          <p>
            {warranty.days}-day warranty, {warranty.state === "active" ? "valid until" : "ended"}{" "}
            <span className="font-medium">{formatManila(warranty.expiresAt)}</span>
          </p>
        )}

        {claims.length > 0 && (
          <ul className="flex flex-col gap-3">
            {claims.map((claim) => (
              <ClaimItem key={claim.id} claim={claim} />
            ))}
          </ul>
        )}

        {canClaim && (
          <Link
            href={`/customer/jobs/${booking.id}/claim`}
            className={buttonClasses({ variant: "secondary", className: "sm:self-start" })}
          >
            File a warranty claim
          </Link>
        )}
      </div>
    </Card>
  );
}

function ClaimItem({ claim }: { claim: CustomerClaim }) {
  const status = CLAIM_STATUS[claim.status];
  return (
    <li className="flex flex-col gap-1.5 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-medium">Claim filed {formatManila(claim.created_at)}</h4>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <p className="break-words text-gray-600 dark:text-gray-400">{claim.description}</p>
      {claim.status === "open" && (
        <p className="text-gray-500 dark:text-gray-400">A coordinator is reviewing your claim.</p>
      )}
      {claim.linkedTicket && <p>Rework ticket: {claim.linkedTicket}, at no extra charge.</p>}
      {claim.resolution_note && (
        <p className="break-words">
          <span className="text-gray-500 dark:text-gray-400">Reply from FindFIX: </span>
          {claim.resolution_note}
        </p>
      )}
    </li>
  );
}
