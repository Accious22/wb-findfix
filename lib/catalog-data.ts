import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import type { Id, Service, ServiceTier, TierLevel } from "@/types";

/**
 * Read helpers for the customer service catalog (FF-19, FF-23; REQ-CUS-01). They read Supabase
 * as the signed-in user, so RLS shows customers only active categories and services. Only
 * active services in active categories are returned, whoever is signed in.
 */

export type CatalogService = Service & {
  categoryName: string;
  /** Lowest tier price, shown as "from" on the catalog card. */
  fromPrice: number | null;
  tierCount: number;
};

/** Commission rates are not read here: customers don't need them (ETH-02). */
export type CatalogCategory = { id: Id; name: string; description: string; services: CatalogService[] };

export type CatalogData = { categories: CatalogCategory[]; tiers: ServiceTier[] };

const TIER_ORDER: Record<TierLevel, number> = { basic: 0, standard: 1, complex: 2 };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  is_active: boolean;
  service_categories: { id: string; name: string; description: string };
  service_tiers: (Omit<ServiceTier, "price"> & { price: number | string })[];
};

const SELECT =
  "id, category_id, name, description, is_active, service_categories!inner(id, name, description), service_tiers(id, service_id, level, price, inclusions, exclusions, warranty_days)";

function toTiers(row: Row): ServiceTier[] {
  return row.service_tiers
    .map((tier) => ({ ...tier, price: Number(tier.price) }))
    .sort((a, b) => TIER_ORDER[a.level] - TIER_ORDER[b.level]);
}

function toService(row: Row, tiers: ServiceTier[]): CatalogService {
  return {
    id: row.id,
    category_id: row.category_id,
    name: row.name,
    description: row.description,
    is_active: row.is_active,
    categoryName: row.service_categories.name,
    fromPrice: tiers.length ? Math.min(...tiers.map((t) => t.price)) : null,
    tierCount: tiers.length,
  };
}

/**
 * Active services grouped by category, with every tier. Categories with no active services are
 * left out. Returns null if the catalog could not be read, so a failure never looks empty.
 */
export async function getCatalog(): Promise<CatalogData | null> {
  // The Supabase client reads the clock (token expiry); io() keeps that out of the static shell.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select(SELECT)
    .eq("is_active", true)
    .eq("service_categories.is_active", true)
    .order("name")
    .overrideTypes<Row[], { merge: false }>();
  if (error || !data) {
    console.error("catalog read failed", error?.code ?? "no data");
    return null;
  }
  const byCategory = new Map<string, CatalogCategory>();
  const tiers: ServiceTier[] = [];
  for (const row of data) {
    const rowTiers = toTiers(row);
    tiers.push(...rowTiers);
    const cat = row.service_categories;
    const entry = byCategory.get(cat.id) ?? { id: cat.id, name: cat.name, description: cat.description, services: [] };
    entry.services.push(toService(row, rowTiers));
    byCategory.set(cat.id, entry);
  }
  const categories = [...byCategory.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { categories, tiers };
}

/**
 * One active service with its tiers. "missing" if it does not exist, is inactive, or is in an
 * inactive category; null if the read failed.
 */
export const getServiceDetail = cache(async (serviceId: Id): Promise<{ service: CatalogService; tiers: ServiceTier[] } | "missing" | null> => {
  if (!UUID.test(serviceId)) return "missing";
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select(SELECT)
    .eq("id", serviceId)
    .eq("is_active", true)
    .eq("service_categories.is_active", true)
    .overrideTypes<Row[], { merge: false }>();
  if (error || !data) {
    console.error("service read failed", error?.code ?? "no data");
    return null;
  }
  const row = data[0];
  if (!row) return "missing";
  const tiers = toTiers(row);
  return { service: toService(row, tiers), tiers };
});
