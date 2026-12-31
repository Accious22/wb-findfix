"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Card, cn, jobStatusLabel, StatusBadge } from "@/components/ui";
import type { ArrivalWindow, JobTracker as JobTrackerData, TrackerStep } from "@/lib/job-tracker";
import { createClient } from "@/lib/supabase";
import { formatCalendarDay, formatManilaDateTime, formatManilaTime } from "@/lib/utils";
import type { JobStatus } from "@/types";
import { BookingStatusBadge } from "../../booking-status-badge";

/** Polling interval when Realtime is not connected (REQ-NTF-03 fallback). */
const POLL_MS = 15_000;
/** Safety-net polling interval while Realtime is connected. */
const REALTIME_POLL_MS = 60_000;

type Connection = "realtime" | "polling" | "offline";

/**
 * Keeps the tracker current without a page refresh (FF-40, REQ-CUS-05, REQ-NTF-03):
 * - Supabase Realtime: listens for changes to this job and its status history and refetches.
 *   RLS applies to Realtime too, so a customer only receives events for their own job.
 * - Polling fallback: refetches every 15 seconds while Realtime is not connected, and every
 *   60 seconds as a safety net while it is.
 * - Refetches when the tab becomes visible or the device comes back online; pauses while hidden.
 * Listening stops once the job is closed or cancelled.
 */
function useLiveTracker(initial: JobTrackerData) {
  const [tracker, setTracker] = useState(initial);
  const [realtime, setRealtime] = useState(false);
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef(initial.status);
  const dataUrl = `/customer/jobs/${encodeURIComponent(initial.jobId)}/track/data`;

  const apply = useCallback((next: JobTrackerData) => {
    if (next.status !== statusRef.current) {
      statusRef.current = next.status;
      setAnnouncement(`Status changed to ${jobStatusLabel[next.status]}.`);
    }
    setTracker(next);
  }, []);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(dataUrl, { cache: "no-store", signal });
        if (!response.ok) throw new Error(`Tracker request failed (${response.status}).`);
        apply((await response.json()) as JobTrackerData);
        setUpdatedAt(new Date());
        setOffline(false);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setOffline(true);
      }
    },
    [apply, dataUrl],
  );

  const live = tracker.live;

  // Supabase Realtime. Skipped when Supabase is not configured (for example a local setup
  // without .env.local); polling still runs. Until FF-45 and FF-46 add the jobs tables to the
  // Realtime publication the channel reports an error and polling carries the updates.
  useEffect(() => {
    if (!live || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    const supabase = createClient();
    const jobId = initial.jobId;
    const channel = supabase
      .channel(`job-tracker:${jobId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "jobs", filter: `id=eq.${jobId}` }, () => {
        void refresh();
      })
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "job_status_history", filter: `job_id=eq.${jobId}` },
        () => {
          void refresh();
        },
      )
      .subscribe((status) => setRealtime(status === "SUBSCRIBED"));
    return () => {
      setRealtime(false);
      void supabase.removeChannel(channel);
    };
  }, [initial.jobId, live, refresh]);

  // Polling fallback, paused while the tab is hidden.
  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      timer = setTimeout(async () => {
        await refresh(controller.signal);
        schedule();
      }, realtime ? REALTIME_POLL_MS : POLL_MS);
    };
    const refreshNow = () => {
      if (document.visibilityState === "hidden") return clearTimeout(timer);
      void refresh(controller.signal).then(schedule);
    };

    // The page may have been prerendered, so read the latest state straight away.
    refreshNow();
    document.addEventListener("visibilitychange", refreshNow);
    window.addEventListener("online", refreshNow);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refreshNow);
      window.removeEventListener("online", refreshNow);
    };
  }, [live, realtime, refresh]);

  const connection: Connection | null = !live ? null : offline ? "offline" : realtime ? "realtime" : "polling";
  return { tracker, connection, updatedAt, announcement, apply, dataUrl };
}

export function JobTracker({ initial, allowSimulation }: { initial: JobTrackerData; allowSimulation: boolean }) {
  const { tracker, connection, updatedAt, announcement, apply, dataUrl } = useLiveTracker(initial);

  return (
    <>
      <Link
        href={`/customer/jobs/${tracker.jobId}`}
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg px-2 text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400"
      >
        ← Booking details
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">Ticket {tracker.ticket}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Track: {tracker.serviceName}</h1>
            <BookingStatusBadge status={tracker.status} />
          </div>
        </div>
        <LiveIndicator connection={connection} updatedAt={updatedAt} />
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      <StatusNotice status={tracker.status} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Technician and schedule">
          <dl className="grid grid-cols-1 gap-3 text-sm">
            <Row label="Technician">{tracker.technicianName ?? "Finding a technician"}</Row>
            <Row label="Schedule">
              {formatCalendarDay(tracker.schedule.date)}, {tracker.schedule.slotStart}–{tracker.schedule.slotEnd}
            </Row>
            <Row label="Arrival">
              <ArrivalText arrival={tracker.arrival} />
            </Row>
            <Row label="Address">{tracker.address}</Row>
          </dl>
        </Card>

        <Card title="Progress">
          <ProgressSteps steps={tracker.steps} cancelled={tracker.status === "cancelled"} />
        </Card>
      </div>

      <Card title="Status timeline" description="Every update on this job, newest first. Times are in Philippine time.">
        <ol className="flex flex-col">
          {tracker.timeline.map((entry, index) => (
            <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
              {index < tracker.timeline.length - 1 && (
                <span aria-hidden="true" className="absolute top-3 left-[5px] h-full w-px bg-gray-200 dark:bg-gray-800" />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-white dark:border-gray-950",
                  index === 0 ? "bg-blue-600 ring-4 ring-blue-100 dark:ring-blue-950" : "bg-gray-400 dark:bg-gray-600",
                )}
              />
              <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {jobStatusLabel[entry.status]}
                  {index === 0 && <StatusBadge tone="info">Latest</StatusBadge>}
                </p>
                <p className="text-gray-500 dark:text-gray-400">
                  <time dateTime={entry.at}>{formatManilaDateTime(entry.at)}</time> · {entry.actorName} ({entry.actorRole})
                </p>
                {entry.note && <p className="text-gray-600 dark:text-gray-400">{entry.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {allowSimulation && tracker.live && <SimulateButton dataUrl={dataUrl} onUpdate={apply} />}
    </>
  );
}

function LiveIndicator({ connection, updatedAt }: { connection: Connection | null; updatedAt: Date | null }) {
  const label =
    connection === null
      ? "Job finished, no more updates"
      : connection === "realtime"
        ? "Live"
        : connection === "polling"
          ? "Auto-updating"
          : "Reconnecting…";
  return (
    <p className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          connection === "realtime" && "animate-pulse bg-green-500",
          connection === "polling" && "bg-blue-500",
          connection === "offline" && "bg-amber-500",
          connection === null && "bg-gray-400",
        )}
      />
      <span>
        {label}
        {updatedAt && (
          <>
            {" "}
            · Updated <time dateTime={updatedAt.toISOString()}>{formatManilaTime(updatedAt)}</time>
          </>
        )}
      </span>
    </p>
  );
}

const NOTICES: Partial<Record<JobStatus, { tone: string; text: string }>> = {
  awaiting_assignment: { tone: "info", text: "We are offering your job to nearby technicians." },
  escalated: {
    tone: "warning",
    text: "No technician has accepted yet. A coordinator is assigning one for you.",
  },
  pending_change_approval: {
    tone: "warning",
    text: "Your technician asked for a change to the job. Please review it to continue.",
  },
  disputed: { tone: "warning", text: "Your dispute is open. A coordinator will review it." },
  warranty: { tone: "info", text: "Your warranty claim is open." },
  cancelled: { tone: "neutral", text: "This booking was cancelled." },
};

function StatusNotice({ status }: { status: JobStatus }) {
  const notice = NOTICES[status];
  if (!notice) return null;
  return (
    <p
      className={cn(
        "rounded-lg border px-4 py-3 text-sm",
        notice.tone === "info" && "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200",
        notice.tone === "warning" &&
          "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
        notice.tone === "neutral" &&
          "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300",
      )}
    >
      {notice.text}
    </p>
  );
}

/** REQ-BKG-07: the estimated arrival window comes from the booked slot. */
function ArrivalText({ arrival }: { arrival: ArrivalWindow }) {
  const slot = `${arrival.start}–${arrival.end} on ${formatCalendarDay(arrival.date)}`;
  switch (arrival.state) {
    case "pending":
      return <>Between {slot}, once a technician is assigned</>;
    case "expected":
      return <>Arrives between {slot}</>;
    case "arrived":
      return arrival.arrivedAt ? (
        <>
          Arrived at <time dateTime={arrival.arrivedAt}>{formatManilaTime(arrival.arrivedAt)}</time> (window {arrival.start}–
          {arrival.end})
        </>
      ) : (
        <>Arrived (window {arrival.start}–{arrival.end})</>
      );
    case "none":
      return <>No visit, the booking was cancelled</>;
  }
}

function ProgressSteps({ steps, cancelled }: { steps: TrackerStep[]; cancelled: boolean }) {
  return (
    <ol className="flex flex-col gap-3 text-sm">
      {steps.map((step) => (
        <li key={step.key} className="flex items-start gap-3" aria-current={step.state === "current" ? "step" : undefined}>
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
              step.state === "done" && "border-green-600 bg-green-600 text-white",
              step.state === "current" &&
                (cancelled ? "border-gray-400 bg-gray-100 dark:bg-gray-800" : "border-blue-600 bg-blue-50 dark:bg-blue-950"),
              step.state === "upcoming" && "border-gray-300 dark:border-gray-700",
            )}
          >
            {step.state === "done" ? "✓" : ""}
          </span>
          <div className="flex flex-col">
            <span
              className={cn(
                step.state === "upcoming" ? "text-gray-400 dark:text-gray-500" : "font-medium",
                step.state === "current" && !cancelled && "text-blue-700 dark:text-blue-300",
              )}
            >
              {step.label}
              <span className="sr-only">
                {step.state === "done" ? " (done)" : step.state === "current" ? " (current step)" : " (not yet)"}
              </span>
            </span>
            {step.at && (
              <time dateTime={step.at} className="text-gray-500 dark:text-gray-400">
                {formatManilaDateTime(step.at)}
              </time>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Development only: moves the sample job one step so reviewers can watch the page update. */
function SimulateButton({ dataUrl, onUpdate }: { dataUrl: string; onUpdate: (tracker: JobTrackerData) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-gray-300 p-3 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
      <Button
        variant="secondary"
        size="sm"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const response = await fetch(dataUrl, { method: "POST" });
            if (response.ok) onUpdate((await response.json()) as JobTrackerData);
          } finally {
            setBusy(false);
          }
        }}
      >
        Simulate next update
      </Button>
      <span>Development only. Open this page in a second tab to see it update there without a refresh.</span>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
