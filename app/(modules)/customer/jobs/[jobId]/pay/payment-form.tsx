"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { Button, buttonClasses, Input, useToast } from "@/components/ui";
import { checkPayment, MAX_REFERENCE, PAYMENT_METHOD_LABEL, PAYMENT_METHODS, PROOF_TYPES, type PaymentField } from "@/lib/payment-rules";
import { formatCurrency, formatManilaDateTime } from "@/lib/utils";
import type { Payment, PaymentMethod } from "@/types";
import { PaymentStatusBadge } from "../payment-status-badge";
import { submitPayment } from "./actions";

const REFERENCE_HINT: Record<PaymentMethod, string> = {
  cash: "Optional. Add the number if your technician gave you a paper receipt.",
  gcash: "In GCash, open the transaction to see its reference number.",
  bank_transfer: "Shown on your bank's confirmation screen or slip.",
};

export function PaymentForm({ jobId, amountDue }: { jobId: string; amountDue: number }) {
  const { toast } = useToast();
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [referenceNo, setReferenceNo] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<PaymentField, string>>>({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState<Payment | null>(null);
  const [pending, startTransition] = useTransition();

  if (sent) return <PaymentSent jobId={jobId} payment={sent} proofName={proof?.name ?? null} />;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const input = { method, referenceNo, proof: proof && { name: proof.name, type: proof.type, size: proof.size } };
    const check = checkPayment(input);
    setErrors(check.ok ? {} : check.errors);
    if (!check.ok) return;
    startTransition(async () => {
      try {
        const result = await submitPayment(jobId, input, amountDue);
        if (result.status === "submitted") {
          setSent(result.payment);
          toast({ title: "Payment submitted", tone: "success" });
        } else if (result.status === "invalid") {
          setErrors(result.errors);
        } else {
          setError(result.message);
        }
      } catch {
        setError("We could not send your payment details. Check your connection and try again.");
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <fieldset aria-describedby={errors.method ? "method-error" : undefined} className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Payment method</legend>
        {PAYMENT_METHODS.map((m) => (
          <label
            key={m}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-gray-300 px-3 text-sm font-medium has-checked:border-blue-600 has-checked:bg-blue-50 has-focus-visible:outline-2 has-focus-visible:outline-blue-600 dark:border-gray-700 dark:has-checked:bg-blue-950"
          >
            <input
              type="radio"
              name="method"
              value={m}
              checked={method === m}
              onChange={() => {
                setMethod(m);
                setErrors({});
              }}
              className="size-4 accent-blue-600"
            />
            {PAYMENT_METHOD_LABEL[m]}
          </label>
        ))}
        {errors.method && (
          <p id="method-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
            {errors.method}
          </p>
        )}
      </fieldset>

      {method && (
        <>
          <Input
            name="referenceNo"
            label="Reference number"
            hint={REFERENCE_HINT[method]}
            error={errors.referenceNo}
            value={referenceNo}
            maxLength={MAX_REFERENCE}
            autoComplete="off"
            onChange={(e) => {
              setReferenceNo(e.target.value);
              setErrors((current) => ({ ...current, referenceNo: undefined }));
            }}
          />
          <Input
            name="proof"
            type="file"
            label={method === "cash" ? "Photo of the paper receipt (optional)" : "Or upload proof of payment"}
            hint="JPG, PNG, WebP, or PDF, up to 5 MB."
            error={errors.proof}
            accept={PROOF_TYPES.join(",")}
            className="py-1.5 file:mr-3 file:h-8 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:text-sm file:font-medium dark:file:bg-gray-800 dark:file:text-gray-100"
            onChange={(e) => {
              setProof(e.target.files?.[0] ?? null);
              setErrors((current) => ({ ...current, proof: undefined, referenceNo: undefined }));
            }}
          />
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <Button type="submit" fullWidth loading={pending}>
        Submit payment of {formatCurrency(amountDue)}
      </Button>
    </form>
  );
}

function PaymentSent({ jobId, payment, proofName }: { jobId: string; payment: Payment; proofName: string | null }) {
  const rows: [string, string][] = [
    ["Amount", formatCurrency(payment.amount)],
    ["Method", PAYMENT_METHOD_LABEL[payment.method]],
    ...(payment.reference_no ? [["Reference number", payment.reference_no] as [string, string]] : []),
    ...(proofName ? [["Proof", proofName] as [string, string]] : []),
    ["Sent", formatManilaDateTime(payment.created_at)],
  ];
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div role="status" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">Payment details sent</h2>
          <PaymentStatusBadge status={payment.status} />
        </div>
        <dl className="flex flex-col gap-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="shrink-0 text-gray-600 dark:text-gray-400">{label}</dt>
              <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p>The Coordinator will check it. Your receipt appears on the booking once it is verified.</p>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Sample data: nothing is saved or uploaded until the payments table is connected, so the booking still shows the old payment
        status.
      </p>
      <Link href={`/customer/jobs/${jobId}`} className={buttonClasses({ variant: "secondary", className: "self-start" })}>
        Back to booking
      </Link>
    </div>
  );
}
