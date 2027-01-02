"use server";

import { revalidatePath } from "next/cache";
import { databaseMessage, isUuid, parseName } from "@/lib/admin-catalog";
import { adminClient, done, failed, NOT_ADMIN, type AdminActionResult } from "../_components/admin-action";

/**
 * Admin service area actions (FF-22; REQ-ADM-07, BR-06 proximity). Barangays in use are
 * deactivated, not deleted. Neighbor pairs are stored both ways by the 0002 trigger.
 */

function refresh() {
  revalidatePath("/admin/areas");
  revalidatePath("/customer/book");
}

export async function saveArea(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  const name = parseName(form.get("name"), 100, "Barangay");
  const city = parseName(form.get("city"), 100, "City");
  if (!name.ok) return failed(name.error);
  if (!city.ok) return failed(city.error);
  const row = { name: name.value, city: city.value };
  const { data, error } = isUuid(id)
    ? await supabase.from("service_areas").update(row).eq("id", id).select("id")
    : await supabase.from("service_areas").insert(row).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The barangay could not be saved. Refresh the page and try again."));
  refresh();
  return done(isUuid(id) ? "Barangay saved." : "Barangay added.");
}

export async function setAreaActive(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  const active = form.get("active");
  if (!isUuid(id) || (active !== "true" && active !== "false")) return failed("That request was not valid.");
  const { data, error } = await supabase.from("service_areas").update({ is_active: active === "true" }).eq("id", id).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The barangay could not be updated. Refresh the page and try again."));
  refresh();
  return done(active === "true" ? "Barangay reactivated." : "Barangay deactivated: no new bookings there.");
}

export async function addNeighbor(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const areaId = form.get("areaId");
  const neighborId = form.get("neighborId");
  if (!isUuid(areaId) || !isUuid(neighborId)) return failed("Choose a neighboring barangay.");
  if (areaId === neighborId) return failed("A barangay can't be its own neighbor.");
  const { error } = await supabase.from("barangay_adjacency").insert({ area_id: areaId, neighbor_area_id: neighborId });
  if (error?.code === "23505") return failed("They are already neighbors.");
  if (error) return failed(databaseMessage(error.code, "The neighbor could not be added."));
  refresh();
  return done("Neighbor added (both ways).");
}

export async function removeNeighbor(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const areaId = form.get("areaId");
  const neighborId = form.get("neighborId");
  if (!isUuid(areaId) || !isUuid(neighborId)) return failed("That request was not valid.");
  const { error } = await supabase
    .from("barangay_adjacency")
    .delete()
    .eq("area_id", areaId)
    .eq("neighbor_area_id", neighborId);
  if (error) return failed(databaseMessage(error.code, "The neighbor could not be removed."));
  refresh();
  return done("Neighbor removed (both ways).");
}
