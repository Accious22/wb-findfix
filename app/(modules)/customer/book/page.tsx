import type { Metadata } from "next";
import { Suspense } from "react";
import { SampleDataNotice } from "@/components/ui";
import { getCatalog } from "@/lib/catalog-data";
import { mockAreas, mockProperties, mockTiers, mockUserByRole } from "@/lib/mock-data";
import { BookingWizard } from "./booking-wizard";

export const metadata: Metadata = { title: "Book a service" };

export default function BookPage() {
  const customer = mockUserByRole.customer;
  const services = getCatalog().flatMap((category) => category.services);
  const serviceIds = new Set(services.map((s) => s.id));

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Book a service</h1>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      {/* The wizard reads ?service= and ?tier= from the catalog's Book buttons. */}
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <BookingWizard
          services={services}
          tiers={mockTiers.filter((t) => serviceIds.has(t.service_id))}
          properties={mockProperties.filter((p) => p.customer_id === customer.id)}
          areas={mockAreas.filter((a) => a.is_active)}
        />
      </Suspense>
    </>
  );
}
