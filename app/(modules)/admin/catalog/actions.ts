"use server";

import { revalidatePath } from "next/cache";
import {
  databaseMessage,
  isTierLevel,
  isUuid,
  parseCommissionPercent,
  parseDescription,
  parseLines,
  parseName,
  parsePrice,
  parseWarrantyDays,
} from "@/lib/admin-catalog";
import { adminClient, done, failed, NOT_ADMIN, type AdminActionResult } from "../_components/admin-action";

/**
 * Admin catalog actions (FF-22; REQ-ADM-03, BR-01, BR-02, BR-03). Rows in use are deactivated,
 * never deleted (0002). Price and commission changes are audit-logged by FF-27's triggers.
 */

function refresh() {
  revalidatePath("/admin/catalog");
  revalidatePath("/customer/services", "layout");
  revalidatePath("/customer/book");
}

/** Create a category (no id) or update one (id). */
export async function saveCategory(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  const name = parseName(form.get("name"), 100);
  const description = parseDescription(form.get("description"));
  const rate = parseCommissionPercent(form.get("commission"));
  for (const field of [name, description, rate]) if (!field.ok) return failed(field.error);
  if (!name.ok || !description.ok || !rate.ok) return failed("Check the fields.");
  const row = { name: name.value, description: description.value, commission_rate: rate.value };

  const { data, error } = isUuid(id)
    ? await supabase.from("service_categories").update(row).eq("id", id).select("id")
    : await supabase.from("service_categories").insert(row).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The category could not be saved. Refresh the page and try again."));
  refresh();
  return done(isUuid(id) ? "Category saved." : "Category added.");
}

/** Create a service in a category (no id) or update one (id). */
export async function saveService(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  const categoryId = form.get("categoryId");
  const name = parseName(form.get("name"), 120);
  const description = parseDescription(form.get("description"));
  if (!name.ok) return failed(name.error);
  if (!description.ok) return failed(description.error);

  if (!isUuid(id) && !isUuid(categoryId)) return failed("Choose a category.");
  const row = { name: name.value, description: description.value };
  const { data, error } = isUuid(id)
    ? await supabase.from("services").update(row).eq("id", id).select("id")
    : await supabase.from("services").insert({ ...row, category_id: categoryId as string }).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The service could not be saved. Refresh the page and try again."));
  refresh();
  return done(isUuid(id) ? "Service saved." : "Service added.");
}

const ACTIVE_TABLES = { category: "service_categories", service: "services" } as const;

/** Deactivate or reactivate a category or service. Customers stop seeing it at once. */
export async function setCatalogActive(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  const kind = form.get("kind");
  const active = form.get("active");
  if (!isUuid(id) || (kind !== "category" && kind !== "service") || (active !== "true" && active !== "false")) {
    return failed("That request was not valid.");
  }
  const { data, error } = await supabase.from(ACTIVE_TABLES[kind]).update({ is_active: active === "true" }).eq("id", id).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "It could not be updated. Refresh the page and try again."));
  refresh();
  return done(active === "true" ? "Reactivated." : "Deactivated: customers no longer see it or anything under it.");
}

/** Create or update the tier of one level for a service (one tier per level, BR-03). */
export async function saveTier(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const serviceId = form.get("serviceId");
  const level = form.get("level");
  if (!isUuid(serviceId) || !isTierLevel(level)) return failed("That request was not valid.");
  const price = parsePrice(form.get("price"));
  const warranty = parseWarrantyDays(form.get("warrantyDays"));
  const inclusions = parseLines(form.get("inclusions"), "Included");
  const exclusions = parseLines(form.get("exclusions"), "Not included");
  for (const field of [price, warranty, inclusions, exclusions]) if (!field.ok) return failed(field.error);
  if (!price.ok || !warranty.ok || !inclusions.ok || !exclusions.ok) return failed("Check the fields.");

  // null warranty_days lets the BR-03 trigger fill in the level's default.
  const { data, error } = await supabase.from("service_tiers").upsert(
    {
      service_id: serviceId,
      level,
      price: price.value,
      warranty_days: warranty.value,
      inclusions: inclusions.value,
      exclusions: exclusions.value,
    },
    { onConflict: "service_id,level" },
  ).select("id");
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The tier could not be saved. Refresh the page and try again."));
  refresh();
  return done("Tier saved. New bookings use this price; existing bookings keep theirs.");
}

/**
 * Remove a tier that was never booked. A booked tier can't be removed (jobs keep it, 0003);
 * the Admin deactivates its service instead.
 */
export async function removeTier(_prev: AdminActionResult, form: FormData): Promise<AdminActionResult> {
  const supabase = await adminClient();
  if (!supabase) return NOT_ADMIN;
  const id = form.get("id");
  if (!isUuid(id)) return failed("That request was not valid.");
  const { data, error } = await supabase.from("service_tiers").delete().eq("id", id).select("id");
  if (error?.code === "23503") {
    return failed("This tier has bookings, so it stays. To stop new bookings, deactivate the service.");
  }
  if (error || !data?.length) return failed(databaseMessage(error?.code, "The tier could not be removed."));
  refresh();
  return done("Tier removed.");
}
