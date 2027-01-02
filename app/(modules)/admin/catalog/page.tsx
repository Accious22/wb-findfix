import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";
import { CatalogEditor, type CatalogCategory } from "./catalog-editor";

export const metadata: Metadata = { title: "Catalog" };

/** FF-22 (REQ-ADM-03): the Admin manages categories, services, tiers, and prices. Live data. */
export default function AdminCatalogPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Catalog</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Categories, services, and their fixed-price tiers. Price and commission changes are recorded in the audit log and
          apply to new bookings only; existing bookings keep their price.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-gray-600 dark:text-gray-400">Loading the catalog…</p>}>
        <CatalogContent />
      </Suspense>
    </>
  );
}

async function CatalogContent() {
  const me = await getCurrentUser();
  if (me?.role !== "admin") redirect("/login?next=/admin/catalog");

  const supabase = await createClient();
  // Admins read every row, active or not (0002 RLS).
  const { data, error } = await supabase
    .from("service_categories")
    .select(
      "id, name, description, commission_rate, is_active, services(id, name, description, is_active, service_tiers(id, level, price, inclusions, exclusions, warranty_days))",
    )
    .order("name")
    .order("name", { referencedTable: "services" });
  const { data: setting } = await supabase.from("app_settings").select("value").eq("key", "default_commission_rate").maybeSingle();

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-700 dark:text-red-400">
        The catalog could not be loaded. Please refresh the page.
      </p>
    );
  }
  const defaultRate = typeof setting?.value === "number" ? setting.value : 0.15;
  return <CatalogEditor categories={(data ?? []) as CatalogCategory[]} defaultRate={defaultRate} />;
}
