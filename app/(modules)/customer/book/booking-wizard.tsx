"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { Button, buttonClasses, cn, Input, Select, StatusBadge } from "@/components/ui";
import { BOOKING_SLOTS, bookableDates, TIER_LABEL, type BookingField, type BookingRequest } from "@/lib/booking";
import { formatCurrency } from "@/lib/utils";
import type { Property, ServiceArea, ServiceTier } from "@/types";
import { confirmBooking, loadAvailability, type AvailabilityResult } from "./actions";

/** The catalog fields the wizard shows. */
export type WizardService = { id: string; name: string; categoryName: string };


const STEPS = ["Service and price", "Address", "Date and time", "Review and confirm"] as const;

type Props = {
  services: WizardService[];
  tiers: ServiceTier[];
  properties: Property[];
  areas: ServiceArea[];
};

const dayFormat = new Intl.DateTimeFormat("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
function formatDay(date: string): string {
  return dayFormat.format(new Date(`${date}T00:00:00Z`));
}
function formatSlot(start: string): string {
  const slot = BOOKING_SLOTS.find((s) => s.start === start);
  return slot ? `${slot.start}–${slot.end}` : start;
}

export function BookingWizard({ services, tiers, properties, areas }: Props) {
  const params = useSearchParams();
  const startService = services.some((s) => s.id === params.get("service")) ? params.get("service")! : "";
  const startTier = tiers.some((t) => t.id === params.get("tier") && t.service_id === startService) ? params.get("tier")! : "";

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<BookingRequest>({
    serviceId: startService,
    tierId: startTier,
    propertyId: properties[0]?.id ?? "new",
    addressLine: "",
    areaId: "",
    date: "",
    slotStart: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Partial<Record<BookingField, string>>>({});
  const [confirmed, setConfirmed] = useState<{ jobId: string; ticket: string; price: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  // Open slots come from the database for the chosen barangay (available_slots, FF-26).
  const [availability, setAvailability] = useState<{ areaId: string; result: AvailabilityResult } | null>(null);
  const [loadingSlots, startLoadingSlots] = useTransition();

  const dates = useMemo(() => bookableDates(), []);
  const service = services.find((s) => s.id === form.serviceId);
  const tier = tiers.find((t) => t.id === form.tierId);
  const property = properties.find((p) => p.id === form.propertyId);
  const areaId = form.propertyId === "new" ? form.areaId : (property?.area_id ?? "");
  const areaName = areas.find((a) => a.id === areaId)?.name;
  const address = form.propertyId === "new" ? form.addressLine : property?.address_line;

  function update(patch: Partial<BookingRequest>) {
    setForm((current) => {
      const next = { ...current, ...patch };
      // A new service, tier, or address can change which slots are free.
      if ("serviceId" in patch || "propertyId" in patch || "areaId" in patch) {
        next.date = "";
        next.slotStart = "";
      }
      if ("serviceId" in patch) next.tierId = "";
      return next;
    });
    setErrors({});
  }

  function stepErrors(index: number): Partial<Record<BookingField, string>> {
    if (index === 0 && !tier) return { tier: "Choose a service and one of its price options." };
    if (index === 1) {
      if (form.propertyId === "new" && form.addressLine.trim().length < 5) return { address: "Enter your street address." };
      if (form.propertyId === "new" && form.addressLine.length > 200) return { address: "Keep the address under 200 characters." };
      if (!areaId) return { address: "Choose your barangay." };
    }
    if (index === 2 && (!form.date || !form.slotStart)) return { slot: "Pick a date and a time slot." };
    return {};
  }

  const slotsFor = availability?.areaId === areaId && availability.result.ok ? availability.result.byDate : null;
  const isOpen = (date: string, start: string) => slotsFor?.[date]?.includes(start) ?? false;

  // Only the latest request may set availability, so a slow older answer can't win.
  const latestRequest = useRef(0);

  function loadSlots(area: string) {
    const request = ++latestRequest.current;
    startLoadingSlots(async () => {
      let result: AvailabilityResult;
      try {
        result = await loadAvailability(area);
      } catch {
        result = { ok: false, message: "Available times could not be loaded. Please try again." };
      }
      if (request === latestRequest.current) setAvailability({ areaId: area, result });
    });
  }

  function next() {
    const found = stepErrors(step);
    if (Object.keys(found).length > 0) return setErrors(found);
    if (step === 1) loadSlots(areaId);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function confirm() {
    setFailed(false);
    startTransition(async () => {
      try {
        const result = await confirmBooking(form);
        if (result.status === "confirmed") {
          setConfirmed(result);
        } else {
          setErrors(result.errors);
          // Send the customer back to the first step with a problem.
          const back = result.errors.tier ? 0 : result.errors.address ? 1 : 2;
          if (back === 2) {
            // The slot may have just been taken: show fresh availability.
            update({ slotStart: "" });
            setErrors(result.errors);
            loadSlots(areaId);
          }
          setStep(back);
        }
      } catch {
        setFailed(true);
      }
    });
  }

  if (confirmed && service && tier) {
    return (
      <section
        className="flex flex-col items-start gap-4 rounded-2xl border border-gray-200 p-5 sm:p-6 dark:border-gray-800"
        role="status"
      >
        <StatusBadge tone="success">Booking confirmed</StatusBadge>
        <h2 className="text-xl font-semibold">Ticket {confirmed.ticket}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {service.name}, {TIER_LABEL[tier.level]} · {formatDay(form.date)}, {formatSlot(form.slotStart)} ·{" "}
          {formatCurrency(confirmed.price)} fixed price. We&apos;re finding a technician; follow the updates in My jobs.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/customer/jobs/${confirmed.jobId}`} className={buttonClasses()}>
            View booking
          </Link>
          <Link href="/customer/jobs" className={buttonClasses({ variant: "secondary" })}>
            Go to My jobs
          </Link>
        </div>
      </section>
    );
  }

  const summary = (
    <>
      {service ? (
        <dl className="flex flex-col gap-2 text-sm">
          <SummaryRow label="Service" value={service.name} />
          {tier && <SummaryRow label="Option" value={`${TIER_LABEL[tier.level]} · ${tier.warranty_days}-day warranty`} />}
          {address && <SummaryRow label="Address" value={`${address}${areaName ? `, ${areaName}` : ""}`} />}
          {form.date && form.slotStart && <SummaryRow label="Schedule" value={`${formatDay(form.date)}, ${formatSlot(form.slotStart)}`} />}
          {form.notes.trim() && <SummaryRow label="Notes" value={form.notes.trim()} />}
        </dl>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">Choose a service to start.</p>
      )}
      {tier && (
        <div className="flex items-end justify-between border-t border-gray-200 pt-3 dark:border-gray-800">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-gray-500 dark:text-gray-400">Total</span>
            <StatusBadge tone="info">Fixed price</StatusBadge>
          </div>
          <span className="text-2xl font-semibold tabular-nums">{formatCurrency(tier.price)}</span>
        </div>
      )}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Includes labor and the standard trip. Parts are extra only if the option says so, and any extra charge needs your
        approval first.
      </p>
    </>
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-gray-200 p-4 sm:p-6 dark:border-gray-800">
        <div className="flex flex-col gap-2">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Step {step + 1} of {STEPS.length}
          </p>
          <ol className="grid grid-cols-4 gap-1.5" aria-label="Booking steps">
            {STEPS.map((label, index) => (
              <li
                key={label}
                aria-current={index === step ? "step" : undefined}
                className={cn("h-1.5 rounded-full", index <= step ? "bg-gray-900 dark:bg-white" : "bg-gray-200 dark:bg-gray-800")}
              >
                <span className="sr-only">{label}</span>
              </li>
            ))}
          </ol>
          <h2 className="text-lg font-semibold">{STEPS[step]}</h2>
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-4">
            <Select
              name="service"
              label="Service"
              placeholder="Choose a service"
              value={form.serviceId}
              onChange={(e) => update({ serviceId: e.target.value })}
              options={services.map((s) => ({ value: s.id, label: `${s.name} (${s.categoryName})` }))}
            />
            {service && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-medium">Price option</legend>
                {tiers
                  .filter((t) => t.service_id === service.id)
                  .map((t) => (
                    <label
                      key={t.id}
                      className={cn(
                        "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600",
                        form.tierId === t.id
                          ? "border-gray-900 bg-gray-50 dark:border-white dark:bg-gray-900"
                          : "border-gray-200 dark:border-gray-800",
                      )}
                    >
                      <input
                        type="radio"
                        name="tier"
                        value={t.id}
                        checked={form.tierId === t.id}
                        onChange={() => update({ tierId: t.id })}
                        className="sr-only"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="font-medium">{TIER_LABEL[t.level]}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t.inclusions.join(" · ")}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{t.warranty_days}-day warranty</span>
                      </span>
                      <span className="font-semibold tabular-nums">{formatCurrency(t.price)}</span>
                    </label>
                  ))}
              </fieldset>
            )}
            {errors.tier && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {errors.tier}
              </p>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Where should the technician go?</legend>
              {[...properties.map((p) => ({ id: p.id, title: p.label, detail: p.address_line })), { id: "new", title: "Another address", detail: "" }].map(
                (option) => (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer flex-col rounded-xl border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600",
                      form.propertyId === option.id
                        ? "border-gray-900 bg-gray-50 dark:border-white dark:bg-gray-900"
                        : "border-gray-200 dark:border-gray-800",
                    )}
                  >
                    <input
                      type="radio"
                      name="property"
                      value={option.id}
                      checked={form.propertyId === option.id}
                      onChange={() => update({ propertyId: option.id })}
                      className="sr-only"
                    />
                    <span className="font-medium">{option.title}</span>
                    {option.detail && <span className="text-sm text-gray-500 dark:text-gray-400">{option.detail}</span>}
                  </label>
                ),
              )}
            </fieldset>
            {form.propertyId === "new" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  name="addressLine"
                  label="Street address"
                  placeholder="12 Sampaguita St."
                  autoComplete="street-address"
                  maxLength={200}
                  value={form.addressLine}
                  onChange={(e) => update({ addressLine: e.target.value })}
                />
                <Select
                  name="areaId"
                  label="Barangay"
                  placeholder="Choose your barangay"
                  value={form.areaId}
                  onChange={(e) => update({ areaId: e.target.value })}
                  options={areas.map((a) => ({ value: a.id, label: `${a.name}, ${a.city}` }))}
                />
              </div>
            )}
            {errors.address && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {errors.address}
              </p>
            )}
          </div>
        )}

        {step === 2 && service && (
          <div className="flex flex-col gap-4">
            {loadingSlots || availability?.areaId !== areaId ? (
              <p role="status" className="text-sm text-gray-600 dark:text-gray-400">
                Checking available times…
              </p>
            ) : !availability.result.ok ? (
              <div className="flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {availability.result.message}
                </p>
                <Button variant="secondary" onClick={() => loadSlots(areaId)}>
                  Try again
                </Button>
              </div>
            ) : !dates.some((date) => (slotsFor?.[date]?.length ?? 0) > 0) ? (
              <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">
                No technician is free in {areaName ?? "this barangay"} in the next two weeks. Try another address, or check back
                soon.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Date</p>
                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Date">
                    {dates.map((date) => {
                      const open = BOOKING_SLOTS.some((slot) => isOpen(date, slot.start));
                      return (
                        <button
                          key={date}
                          type="button"
                          disabled={!open}
                          aria-pressed={form.date === date}
                          onClick={() => update({ date, slotStart: "" })}
                          className={chip(form.date === date)}
                        >
                          {formatDay(date)}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {form.date && (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">Time</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Time slot">
                      {BOOKING_SLOTS.map((slot) => {
                        const open = isOpen(form.date, slot.start);
                        return (
                          <button
                            key={slot.start}
                            type="button"
                            disabled={!open}
                            aria-pressed={form.slotStart === slot.start}
                            onClick={() => update({ slotStart: slot.start })}
                            className={chip(form.slotStart === slot.start)}
                          >
                            {formatSlot(slot.start)}
                            {!open && <span className="sr-only"> (full)</span>}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Greyed-out times have no technician free.</p>
                  </div>
                )}
              </>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Notes for the technician (optional)</span>
              <textarea
                name="notes"
                rows={3}
                maxLength={500}
                value={form.notes}
                onChange={(e) => update({ notes: e.target.value })}
                placeholder="Describe the problem…"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-blue-600 sm:text-sm dark:border-gray-700 dark:bg-gray-950"
              />
            </label>
            {errors.slot && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {errors.slot}
              </p>
            )}
            {errors.notes && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {errors.notes}
              </p>
            )}
          </div>
        )}

        {step === 3 && service && tier && (
          <div className="flex flex-col gap-3 text-sm">
            <p>Check the details, then confirm. The price below is locked when you confirm.</p>
            {/* Below lg the side summary sits under the buttons, so show the review here, above Confirm. */}
            <div className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4 lg:hidden dark:border-gray-800">
              {summary}
            </div>
            {failed && (
              <p role="alert" className="text-red-600 dark:text-red-400">
                We couldn&apos;t confirm your booking. Please try again.
              </p>
            )}
          </div>
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => setStep((s) => s - 1)} disabled={pending}>
              Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button size="lg" className="flex-1" onClick={next}>
              Next
            </Button>
          ) : (
            <Button size="lg" className="flex-1" onClick={confirm} loading={pending} disabled={loadingSlots}>
              {pending ? "Confirming" : "Confirm booking"}
            </Button>
          )}
        </div>
      </section>

      <aside
        className={cn(
          "flex-col gap-3 rounded-2xl border border-gray-200 p-4 sm:p-5 dark:border-gray-800",
          // On step 4 the review is shown above Confirm on small screens, so this copy is only for lg.
          step === STEPS.length - 1 ? "hidden lg:flex" : "flex",
        )}
        aria-label="Summary"
      >
        <h2 className="font-semibold">Summary</h2>
        {summary}
      </aside>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium break-words whitespace-pre-line">{value}</dd>
    </div>
  );
}

function chip(selected: boolean): string {
  return cn(
    "h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
    "disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300 disabled:line-through dark:disabled:border-gray-800 dark:disabled:text-gray-700",
    selected
      ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
      : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
  );
}
