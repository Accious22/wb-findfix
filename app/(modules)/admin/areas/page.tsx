import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";
import { AreasEditor, type AdminArea } from "./areas-editor";

export const metadata: Metadata = { title: "Service areas" };

/** FF-22 (REQ-ADM-07): the Admin manages barangays and their neighbors (BR-06). Live data. */
export default function AdminAreasPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Service areas</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Barangays served in the pilot city. Customers can book only in an active barangay. Neighbors are used for matching
          technicians nearby.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-gray-600 dark:text-gray-400">Loading barangays…</p>}>
        <AreasContent />
      </Suspense>
    </>
  );
}

async function AreasContent() {
  const me = await getCurrentUser();
  if (me?.role !== "admin") redirect("/login?next=/admin/areas");
  const supabase = await createClient();
  const [{ data: areas, error }, { data: pairs }] = await Promise.all([
    supabase.from("service_areas").select("id, name, city, is_active").order("city").order("name"),
    supabase.from("barangay_adjacency").select("area_id, neighbor_area_id"),
  ]);
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-700 dark:text-red-400">
        Barangays could not be loaded. Please refresh the page.
      </p>
    );
  }
  const rows: AdminArea[] = (areas ?? []).map((area) => ({
    ...area,
    neighborIds: (pairs ?? []).filter((p) => p.area_id === area.id).map((p) => p.neighbor_area_id),
  }));
  return <AreasEditor areas={rows} />;
}
