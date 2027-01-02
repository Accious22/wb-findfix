import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonClasses, Card, StatusBadge } from "@/components/ui";
import { TIER_LABEL } from "@/lib/booking";
import { getServiceDetail } from "@/lib/catalog-data";
import { formatCurrency } from "@/lib/utils";
import { LoadError, requireCustomer } from "../../_components/customer-user";

// Rendered per request for the signed-in user (no generateStaticParams). The shared AppShell
// reads usePathname() outside Suspense, so this page opts out of instant-navigation checks
// (Next 16 route segment config `instant`). Follow-up: a Suspense boundary in AppShell (FF-10).
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/customer/services/[serviceId]">): Promise<Metadata> {
  const { serviceId } = await params;
  const detail = await getServiceDetail(serviceId);
  return { title: detail && detail !== "missing" ? detail.service.name : "Service" };
}

/** FF-19, FF-23 (REQ-CUS-01): one live service with its tiers, inclusions, exclusions, and warranty. */
export default function ServiceDetailPage({ params }: PageProps<"/customer/services/[serviceId]">) {
  return (
    <>
      <Link href="/customer/services" className="self-start text-sm text-blue-600 hover:underline dark:text-blue-400">
        ← All services
      </Link>
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>}>
        <ServiceDetail params={params} />
      </Suspense>
    </>
  );
}

async function ServiceDetail({ params }: { params: PageProps<"/customer/services/[serviceId]">["params"] }) {
  const { serviceId } = await params;
  await requireCustomer(`/customer/services/${serviceId}`);
  const detail = await getServiceDetail(serviceId);
  if (detail === "missing") notFound();
  if (!detail) return <LoadError what="This service" />;
  const { service, tiers } = detail;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">{service.categoryName}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{service.name}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">{service.description}</p>
        </div>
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
