"use client";

import { Card, Input, StatusBadge } from "@/components/ui";
import { Field, controlClasses } from "@/components/ui/field";
import { DEFAULT_WARRANTY_DAYS, TIER_LEVELS, type TierLevelInput } from "@/lib/admin-catalog";
import { formatCurrency } from "@/lib/utils";
import { ActionForm } from "../_components/action-form";
import { removeTier, saveCategory, saveService, saveTier, setCatalogActive } from "./actions";

type Tier = {
  id: string;
  level: TierLevelInput;
  price: number;
  inclusions: string[];
  exclusions: string[];
  warranty_days: number;
};
type Service = { id: string; name: string; description: string; is_active: boolean; service_tiers: Tier[] };
export type CatalogCategory = {
  id: string;
  name: string;
  description: string;
  commission_rate: number | null;
  is_active: boolean;
  services: Service[];
};

const LEVEL_LABEL: Record<TierLevelInput, string> = { basic: "Basic", standard: "Standard", complex: "Complex" };
const percent = (rate: number) => `${Math.round(rate * 10000) / 100}%`;

function TextArea({ id, name, label, hint, defaultValue }: { id: string; name: string; label: string; hint?: string; defaultValue?: string }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <textarea id={id} name={name} rows={3} defaultValue={defaultValue} maxLength={4200} className={`${controlClasses} min-h-24 py-2`} />
    </Field>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return <StatusBadge tone={active ? "success" : "neutral"}>{active ? "Active" : "Inactive"}</StatusBadge>;
}

function ToggleActive({ kind, id, name, active }: { kind: "category" | "service"; id: string; name: string; active: boolean }) {
  return (
    <ActionForm
      action={setCatalogActive}
      hidden={{ kind, id, active: active ? "false" : "true" }}
      submitLabel={active ? "Deactivate" : "Reactivate"}
      variant={active ? "danger" : "secondary"}
      confirm={active ? `Deactivate ${name}? Customers will stop seeing it. Existing bookings are not affected.` : undefined}
    />
  );
}

function TierForm({ service, level }: { service: Service; level: TierLevelInput }) {
  const tier = service.service_tiers.find((t) => t.level === level);
  const key = `${service.id}-${level}`;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-medium">{LEVEL_LABEL[level]}</h4>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {tier ? `${formatCurrency(tier.price)} · ${tier.warranty_days}-day warranty` : "Not offered yet"}
        </span>
      </div>
      <ActionForm action={saveTier} hidden={{ serviceId: service.id, level }} submitLabel={tier ? "Save tier" : "Add tier"}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            name="price"
            id={`price-${key}`}
            label="Fixed price (₱)"
            inputMode="decimal"
            required
            defaultValue={tier ? String(tier.price) : ""}
            hint="Includes labor and the standard trip (BR-01)."
          />
          <Input
            name="warrantyDays"
            id={`warranty-${key}`}
            label="Warranty days"
            inputMode="numeric"
            defaultValue={tier ? String(tier.warranty_days) : ""}
            hint={`Blank uses the default: ${DEFAULT_WARRANTY_DAYS[level]} days (BR-03).`}
          />
          <TextArea id={`inc-${key}`} name="inclusions" label="Included" hint="One item per line." defaultValue={tier?.inclusions.join("\n")} />
          <TextArea id={`exc-${key}`} name="exclusions" label="Not included" hint="One item per line." defaultValue={tier?.exclusions.join("\n")} />
        </div>
      </ActionForm>
      {tier && (
        <ActionForm
          action={removeTier}
          hidden={{ id: tier.id }}
          submitLabel="Remove tier"
          variant="ghost"
          confirm={`Remove the ${LEVEL_LABEL[level]} tier of ${service.name}? This works only if it was never booked.`}
        />
      )}
    </div>
  );
}

function ServiceBlock({ service }: { service: Service }) {
  return (
    <details className="rounded-lg border border-gray-200 dark:border-gray-800">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        <span className="font-medium">{service.name}</span>
        <ActiveBadge active={service.is_active} />
        <span className="text-sm text-gray-600 dark:text-gray-400">{service.service_tiers.length} of 3 tiers</span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-gray-200 p-3 dark:border-gray-800">
        <ActionForm action={saveService} hidden={{ id: service.id }} submitLabel="Save service">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="name" id={`svc-name-${service.id}`} label="Service name" required maxLength={120} defaultValue={service.name} />
            <Input name="description" id={`svc-desc-${service.id}`} label="Description" maxLength={1000} defaultValue={service.description} />
          </div>
        </ActionForm>
        <ToggleActive kind="service" id={service.id} name={service.name} active={service.is_active} />
        <div className="grid gap-3 lg:grid-cols-3">
          {TIER_LEVELS.map((level) => (
            <TierForm key={level} service={service} level={level} />
          ))}
        </div>
      </div>
    </details>
  );
}

function CategoryCard({ category, defaultRate }: { category: CatalogCategory; defaultRate: number }) {
  const rate = category.commission_rate;
  return (
    <Card
      title={category.name}
      description={`Commission: ${rate === null ? `default (${percent(defaultRate)})` : percent(rate)}${category.is_active ? "" : " · inactive"}`}
    >
      <div className="flex flex-col gap-4 px-4 pb-4 sm:px-5 sm:pb-5">
        <ActionForm action={saveCategory} hidden={{ id: category.id }} submitLabel="Save category">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input name="name" id={`cat-name-${category.id}`} label="Category name" required maxLength={100} defaultValue={category.name} />
            <Input name="description" id={`cat-desc-${category.id}`} label="Description" maxLength={1000} defaultValue={category.description} />
            <Input
              name="commission"
              id={`cat-rate-${category.id}`}
              label="Commission (%)"
              inputMode="decimal"
              defaultValue={rate === null ? "" : String(Math.round(rate * 10000) / 100)}
              hint="Blank uses the default rate (BR-02)."
            />
          </div>
        </ActionForm>
        <ToggleActive kind="category" id={category.id} name={category.name} active={category.is_active} />

        <h3 className="text-base font-semibold">Services</h3>
        {category.services.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-400">No services yet.</p>}
        {category.services.map((service) => (
          <ServiceBlock key={service.id} service={service} />
        ))}
        <ActionForm action={saveService} hidden={{ categoryId: category.id }} submitLabel="Add service">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="name" id={`new-svc-${category.id}`} label="New service name" required maxLength={120} />
            <Input name="description" id={`new-svc-desc-${category.id}`} label="Description" maxLength={1000} />
          </div>
        </ActionForm>
      </div>
    </Card>
  );
}

export function CatalogEditor({ categories, defaultRate }: { categories: CatalogCategory[]; defaultRate: number }) {
  return (
    <div className="flex flex-col gap-6">
      {categories.map((category) => (
        <CategoryCard key={category.id} category={category} defaultRate={defaultRate} />
      ))}
      <Card title="Add a category" description="New categories use the default commission unless you set one.">
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ActionForm action={saveCategory} submitLabel="Add category">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input name="name" id="new-cat-name" label="Category name" required maxLength={100} />
              <Input name="description" id="new-cat-desc" label="Description" maxLength={1000} />
              <Input name="commission" id="new-cat-rate" label="Commission (%)" inputMode="decimal" hint="Blank uses the default." />
            </div>
          </ActionForm>
        </div>
      </Card>
    </div>
  );
}
