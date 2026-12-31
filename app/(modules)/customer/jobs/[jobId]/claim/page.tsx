import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonClasses, Card, SampleDataNotice } from "@/components/ui";
import { getCustomerBooking, getCustomerBookings } from "@/lib/customer-jobs";
import { mockUserByRole } from "@/lib/mock-data";
import { claimBlocker, formatManila, getWarranty } from "@/lib/warranty";
import { ClaimForm } from "./claim-form";

// The signed-in customer replaces the sample customer when FF-13 wires the session into pages.
const customerId = mockUserByRole.customer.id;

// Same paths as the booking detail page, so the page shell is prerendered.
export function generateStaticParams() {
  return getCustomerBookings(customerId).map((booking) => ({ jobId: booking.id }));
}

export const metadata: Metadata = { title: "Warranty claim" };

export default function WarrantyClaimPage({ params }: PageProps<"/customer/jobs/[jobId]/claim">) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Warranty claim</h1>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      {/* Whether a claim is allowed depends on the current time, so this part renders per request. */}
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <ClaimScreen params={params} />
      </Suspense>
    </>
  );
}

async function ClaimScreen({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  await connection();
  const booking = getCustomerBooking(customerId, jobId);
  if (!booking) notFound();
  const now = new Date();
  const blocker = claimBlocker(booking, now);
  const warranty = getWarranty(booking, now);

  return (
    <>
      <div className="flex flex-col gap-1 text-sm">
        <p className="font-medium">
          {booking.serviceName} · {booking.ticket}
        </p>
        {warranty.state === "active" && (
          <p className="text-gray-500 dark:text-gray-400">Warranty valid until {formatManila(warranty.expiresAt)}</p>
        )}
      </div>
      {blocker ? (
        <Card>
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">{blocker}</p>
            <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary" })}>
              Back to booking
            </Link>
          </div>
        </Card>
      ) : (
        <ClaimForm jobId={jobId} />
      )}
    </>
  );
}
