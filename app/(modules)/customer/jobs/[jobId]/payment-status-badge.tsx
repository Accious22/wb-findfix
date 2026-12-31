import { StatusBadge, type BadgeTone } from "@/components/ui";
import { PAYMENT_STATUS_LABEL } from "@/lib/payment-rules";
import type { PaymentStatus } from "@/types";

const TONE: Record<PaymentStatus, BadgeTone> = { submitted: "info", verified: "success", rejected: "danger" };

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge tone={TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</StatusBadge>;
}
