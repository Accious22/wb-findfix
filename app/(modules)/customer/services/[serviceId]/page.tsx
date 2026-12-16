import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses, Card, SampleDataNotice, StatusBadge } from "@/components/ui";
import { getActiveServiceIds, getServiceDetail, TIER_LABEL } from "@/lib/catalog-data";
import { formatCurrency } from "@/lib/utils";

export function generateStaticParams() {
  return getActiveServiceIds().map((serviceId) => ({ serviceId }));
}

export async function generateMetadata({ params }: PageProps<"/customer/services/[serviceId]">): Promise<Metadata> {
  const { serviceId } = await params;
  return { title: getServiceDetail(serviceId)?.service.name ?? "Service" };
}

export default async function ServiceDetailPage({ params }: PageProps<"/customer/services/[serviceId]">) {
  const { serviceId } = await params;
  const detail = getServiceDetail(serviceId);
  if (!detail) notFound();
  const { service, tiers } = detail;

  return (
    <>
      <Link href="/customer/services" className="self-start text-sm text-blue-600 hover:underline dark:text-blue-400">
        ← All services
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">{service.categoryName}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{service.name}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">{service.description}</p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>

      {tiers.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Prices for this service are not set yet.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-3">
          {tiers.map((tier) => (
            <li key={tier.id} className="flex">
              <Card
                className="flex-1"
                title={TIER_LABEL[tier.level]}
                description={`${tier.warranty_days}-day service warranty`}
                action={<StatusBadge tone="info">Fixed price</StatusBadge>}
                footer={
                  <Link
                    href={`/customer/book?service=${service.id}&tier=${tier.id}`}
                    className={buttonClasses({ fullWidth: true })}
                  >
                    Book {TIER_LABEL[tier.level]}
                  </Link>
                }
              >
                <div className="flex flex-col gap-4">
                  <p className="text-3xl font-semibold tabular-nums">{formatCurrency(tier.price)}</p>
                  <TierList title="Included" items={tier.inclusions} mark="✓" tone="text-green-600 dark:text-green-400" />
                  <TierList title="Not included" items={tier.exclusions} mark="✕" tone="text-gray-400" />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-gray-500 dark:text-gray-400">
        The price is locked when you book. If the technician finds extra work, you approve any change before it is done.
      </p>
    </>
  );
}

function TierList({ title, items, mark, tone }: { title: string; items: string[]; mark: string; tone: string }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-400">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden="true" className={tone}>
              {mark}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
