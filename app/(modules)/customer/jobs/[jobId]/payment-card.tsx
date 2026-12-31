import Link from "next/link";
import { buttonClasses, Card } from "@/components/ui";
import { PAYMENT_METHOD_LABEL } from "@/lib/payment-rules";
import type { JobPayments } from "@/lib/payments";
import { formatCurrency, formatManilaDateTime } from "@/lib/utils";
import { PaymentStatusBadge } from "./payment-status-badge";

/** Payment status on the booking detail page, with the next step for the customer (FF-49). */
export function PaymentCard({ payments: { job, amountDue, payments, submission } }: { payments: JobPayments }) {
  // Nothing to show until the customer can pay or has paid.
  if (payments.length === 0 && !submission.allowed) return null;
  const retry = payments[0]?.status === "rejected";

  return (
    <Card title="Payment">
      <div className="flex flex-col gap-4 text-sm">
        {submission.allowed && (
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Amount due</span>
            <span className="text-lg font-semibold tabular-nums">{formatCurrency(amountDue)}</span>
          </p>
        )}
        {payments.length > 0 && (
          <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
            {payments.map((payment) => (
              <li key={payment.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {formatCurrency(payment.amount)} · {PAYMENT_METHOD_LABEL[payment.method]}
                  </span>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                <p className="text-gray-500 dark:text-gray-400">
                  Sent {formatManilaDateTime(payment.created_at)}
                  {payment.reference_no ? ` · Ref. ${payment.reference_no}` : ""}
                </p>
                {payment.status === "submitted" && <p>We are checking this payment. You will see the result here.</p>}
                {payment.rejection_reason && <p className="break-words">Reason: {payment.rejection_reason}</p>}
                {payment.status === "verified" && (
                  <Link
                    href={`/customer/jobs/${job.id}/receipt/${payment.id}`}
                    className={buttonClasses({ variant: "secondary", className: "mt-2 self-start" })}
                  >
                    View receipt
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        {submission.allowed && (
          <Link href={`/customer/jobs/${job.id}/pay`} className={buttonClasses({ className: "sm:self-start" })}>
            {retry ? "Send payment again" : "Submit payment"}
          </Link>
        )}
      </div>
    </Card>
  );
}
