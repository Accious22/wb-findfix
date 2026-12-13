/**
 * Read helpers for the service catalog (FF-19, REQ-CUS-01). They read lib/mock-data.ts until the
 * catalog tables and seed data land (FF-14, FF-17); swap the bodies for Supabase queries then.
 */

import { mockCategories, mockServices, mockTiers } from "@/lib/mock-data";
import type { Id, Service, ServiceCategory, ServiceTier, TierLevel } from "@/types";

export type CatalogService = Service & {
  categoryName: string;
  /** Lowest tier price, shown as "from" on the catalog card. */
  fromPrice: number | null;
  tierCount: number;
};

export type CatalogCategory = ServiceCategory & { services: CatalogService[] };

const TIER_ORDER: Record<TierLevel, number> = { basic: 0, standard: 1, complex: 2 };

export const TIER_LABEL: Record<TierLevel, string> = { basic: "Basic", standard: "Standard", complex: "Complex" };

function tiersFor(serviceId: Id): ServiceTier[] {
  return mockTiers
    .filter((tier) => tier.service_id === serviceId)
    .sort((a, b) => TIER_ORDER[a.level] - TIER_ORDER[b.level]);
}

function toCatalogService(service: Service): CatalogService {
  const tiers = tiersFor(service.id);
  return {
    ...service,
    categoryName: mockCategories.find((c) => c.id === service.category_id)?.name ?? "Other",
    fromPrice: tiers.length ? Math.min(...tiers.map((t) => t.price)) : null,
    tierCount: tiers.length,
  };
}

/** Active services grouped by category. Categories with no active services are left out. */
export function getCatalog(): CatalogCategory[] {
  return mockCategories
    .map((category) => ({
      ...category,
      services: mockServices
        .filter((s) => s.category_id === category.id && s.is_active)
        .map(toCatalogService),
    }))
    .filter((category) => category.services.length > 0);
}

/** One active service with its tiers, or null if it does not exist or is inactive. */
export function getServiceDetail(serviceId: Id): { service: CatalogService; tiers: ServiceTier[] } | null {
  const service = mockServices.find((s) => s.id === serviceId && s.is_active);
  if (!service) return null;
  return { service: toCatalogService(service), tiers: tiersFor(service.id) };
}

/** IDs of every active service, for prerendering the detail pages. */
export function getActiveServiceIds(): Id[] {
  return mockServices.filter((s) => s.is_active).map((s) => s.id);
}
