import Link from "next/link";
import { buttonClasses, Card, StatusBadge, type BadgeTone } from "@/components/ui";
import type { JobChangeOrders } from "@/lib/change-orders";
import { formatCurrency, formatManilaDateTime } from "@/lib/utils";
import type { ChangeOrderStatus } from "@/types";

const STATUS: Record<ChangeOrderStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Waiting for you", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "neutral" },
};

/** Extra charges on the booking detail page, with their decisions and the total so far (FF-50). */
export function ChangeOrdersCard({ changeOrders }: { changeOrders: JobChangeOrders }) {
  const { job, orders, pending, currentTotal } = changeOrders;
  if (orders.length === 0) return null;

  return (
    <Card
      title="Extra charges"
      description={pending ? "Work is paused until you approve or reject the new charge." : "Charges added to your fixed price."}
    >
      <div className="flex flex-col gap-4 text-sm">
        <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-col gap-1 py-3 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold tabular-nums">{formatCurrency(order.amount)}</span>
                <StatusBadge tone={STATUS[order.status].tone}>{STATUS[order.status].label}</StatusBadge>
              </div>
              <p className="break-words">{order.reason}</p>
              <p className="text-gray-500 dark:text-gray-400">
                {order.decided_at
                  ? `${STATUS[order.status].label} ${formatManilaDateTime(order.decided_at)}`
                  : `Proposed ${formatManilaDateTime(order.created_at)}`}
              </p>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
          <span className="font-medium">{pending ? "Total before the new charge" : "Total"}</span>
          <span className="text-lg font-semibold tabular-nums">{formatCurrency(currentTotal)}</span>
        </p>
        {pending && (
          <Link href={`/customer/jobs/${job.id}/change-order`} className={buttonClasses({ className: "sm:self-start" })}>
            Review extra charge
          </Link>
        )}
      </div>
    </Card>
  );
}
