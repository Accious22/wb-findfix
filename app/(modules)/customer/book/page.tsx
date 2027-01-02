import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog-data";
import { createClient } from "@/lib/supabase-server";
import type { Property, ServiceArea } from "@/types";
import { LoadError, requireCustomer } from "../_components/customer-user";
import { BookingWizard } from "./booking-wizard";

export const metadata: Metadata = { title: "Book a service" };

/** FF-20, FF-23 (REQ-CUS-02): the booking wizard on live catalog, addresses, and barangays. */
export default function BookPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Book a service</h1>
      {/* The wizard reads ?service= and ?tier= from the catalog's Book buttons. */}
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}>
        <BookContent />
      </Suspense>
    </>
  );
}

async function BookContent() {
  const customer = await requireCustomer("/customer/book");
  const supabase = await createClient();
  const [catalog, { data: properties, error: propertiesError }, { data: areas, error: areasError }] = await Promise.all([
    getCatalog(),
    supabase
      .from("properties")
      .select("id, customer_id, label, address_line, area_id")
      .eq("customer_id", customer.id)
      .order("created_at"),
    supabase.from("service_areas").select("id, name, city, is_active").eq("is_active", true).order("name"),
  ]);
  if (!catalog || propertiesError || areasError) return <LoadError what="The booking form" />;

  const activeAreas = (areas ?? []) as ServiceArea[];
  const activeAreaIds = new Set(activeAreas.map((a) => a.id));
  return (
    <BookingWizard
      services={catalog.categories.flatMap((category) => category.services)}
      tiers={catalog.tiers}
      // Saved addresses in a barangay that is no longer served can't be booked (BR-06).
      properties={((properties ?? []) as Property[]).filter((p) => activeAreaIds.has(p.area_id))}
      areas={activeAreas}
    />
  );
}
