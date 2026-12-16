"use client";

import { useState, useSyncExternalStore } from "react";
import { Button, cn, jobStatusLabel, Modal, StatusBadge, useToast } from "@/components/ui";
import {
  assignJob,
  atRiskReason,
  DISPATCH_LANES,
  eligibleTechnicians,
  laneOf,
  type DispatchData,
  type DispatchJob,
  type DispatchLane,
} from "@/lib/dispatch-board";
import { formatDate, formatDateTime } from "@/lib/utils";

// The current minute, so at-risk jobs move onto the board without a reload. The server snapshot
// is null: the time is only read in the browser, so the prerendered page never goes stale.
function subscribeToMinutes(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
}
const currentMinute = () => Math.floor(Date.now() / 60_000);
const noTimeOnServer = () => null;

type Assignment = { ticket: string; note: string; at: string };

/** Escalated, Unassigned, and At risk lists with manual assignment (FF-05 dispatch board wireframe). */
export function DispatchBoard({ initialData, actorName }: { initialData: DispatchData; actorName: string }) {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, noTimeOnServer);
  const now = minute === null ? null : new Date(minute * 60_000);

  const [data, setData] = useState(initialData);
  const [tab, setTab] = useState<DispatchLane>("escalated");
  const [openJobId, setOpenJobId] = useState<string | null>(null);
  const [recent, setRecent] = useState<Assignment[]>([]);
  const { toast } = useToast();

  // Until the browser knows the time, only Escalated and Unassigned can be worked out.
  const lanes = DISPATCH_LANES.map((lane) => ({
    ...lane,
    jobs: data.jobs
      .filter((job) => (now ? laneOf(job, now) : laneOf(job, new Date(0))) === lane.id)
      .sort((a, b) => Number(b.isUrgent) - Number(a.isUrgent) || (a.scheduledDate + a.slotStart).localeCompare(b.scheduledDate + b.slotStart)),
  }));
  const openJob = data.jobs.find((job) => job.id === openJobId) ?? null;

  function handleAssign(jobId: string, technicianId: string) {
    const result = assignJob(data, jobId, technicianId, { name: actorName }, new Date());
    if (!result.ok) {
      toast({ title: "Not assigned", description: result.error, tone: "error" });
      return;
    }
    const entry = result.job.history[result.job.history.length - 1];
    setData(result.data);
    setRecent((current) => [{ ticket: result.job.ticket, note: entry.note ?? "", at: entry.at }, ...current]);
    setOpenJobId(null);
    toast({ title: `${result.job.ticket} assigned`, description: entry.note ?? undefined, tone: "success" });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Phones show one list at a time, picked with these tabs; md and up show all three side by side. */}
      <div role="tablist" aria-label="Dispatch lists" className="flex gap-2 overflow-x-auto p-1 md:hidden">
        {lanes.map((lane) => (
          <button
            key={lane.id}
            type="button"
            role="tab"
            id={`lane-tab-${lane.id}`}
            aria-selected={tab === lane.id}
            aria-controls={`lane-panel-${lane.id}`}
            onClick={() => setTab(lane.id)}
            className={cn(
              "h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
              tab === lane.id
                ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
            )}
          >
            {lane.label} <span className="ml-1 opacity-70">{lane.id === "at_risk" && !now ? "…" : lane.jobs.length}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {lanes.map((lane) => (
          <section
            key={lane.id}
            id={`lane-panel-${lane.id}`}
            aria-labelledby={`lane-${lane.id}`}
            className={cn(
              "flex min-w-0 flex-col gap-3 rounded-2xl bg-gray-50 p-3 dark:bg-gray-900/60",
              tab !== lane.id && "hidden md:flex",
            )}
          >
            <header className="flex flex-col gap-0.5 px-1">
              <h2 id={`lane-${lane.id}`} className="flex items-center gap-2 font-semibold">
                {lane.label}
                <span className="rounded-full bg-blue-50 px-2 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {lane.id === "at_risk" && !now ? "…" : lane.jobs.length}
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">{lane.hint}</p>
            </header>

            {lane.id === "at_risk" && !now ? (
              <p className="px-1 py-4 text-sm text-gray-500 dark:text-gray-400">Checking slot times…</p>
            ) : lane.jobs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Nothing here right now.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {lane.jobs.map((job) => (
                  <li key={job.id}>
                    <JobCard
                      job={job}
                      technicianName={data.technicians.find((t) => t.id === job.technicianId)?.name ?? null}
                      reason={lane.id === "at_risk" && now ? atRiskReason(job, now) : null}
                      onOpen={() => setOpenJobId(job.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {recent.length > 0 && (
        <section aria-labelledby="recent-assignments" className="flex flex-col gap-2">
          <h2 id="recent-assignments" className="text-lg font-semibold">
            Assigned just now
          </h2>
          <ul className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-400">
            {recent.map((item) => (
              <li key={`${item.ticket}-${item.at}`}>
                <span className="font-medium text-gray-900 dark:text-gray-100">{item.ticket}</span> · {item.note} ·{" "}
                {formatDateTime(item.at)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {openJob && (
        <AssignDialog
          job={openJob}
          data={data}
          onClose={() => setOpenJobId(null)}
          onAssign={(technicianId) => handleAssign(openJob.id, technicianId)}
        />
      )}
    </div>
  );
}

function JobCard({
  job,
  technicianName,
  reason,
  onOpen,
}: {
  job: DispatchJob;
  technicianName: string | null;
  reason: string | null;
  onOpen: () => void;
}) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <h3 className="font-semibold">{job.ticket}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">{job.serviceName}</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {job.isUrgent && <StatusBadge tone="danger">Urgent</StatusBadge>}
          <StatusBadge status={job.status} />
        </div>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        {job.areaName} · {formatDate(job.scheduledDate)}, {job.slotStart}–{job.slotEnd}
      </p>
      {technicianName && <p className="text-sm text-gray-500 dark:text-gray-400">Technician: {technicianName}</p>}
      {reason && <p className="text-sm font-medium text-amber-700 dark:text-amber-300">{reason}</p>}
      <Button variant="secondary" className="self-start" onClick={onOpen}>
        {job.technicianId ? "Reassign" : "Assign"}
      </Button>
    </article>
  );
}

function AssignDialog({
  job,
  data,
  onClose,
  onAssign,
}: {
  job: DispatchJob;
  data: DispatchData;
  onClose: () => void;
  onAssign: (technicianId: string) => void;
}) {
  const options = eligibleTechnicians(job, data);
  const [choice, setChoice] = useState(options[0]?.id ?? "");
  const verb = job.technicianId ? "Reassign" : "Assign";

  return (
    <Modal
      open
      onClose={onClose}
      title={`${verb} ${job.ticket}`}
      description={`${job.serviceName} · ${job.areaName} · ${formatDate(job.scheduledDate)}, ${job.slotStart}–${job.slotEnd}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!choice} onClick={() => onAssign(choice)}>
            {verb}
          </Button>
        </>
      }
    >
      <div className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto">
        {job.description && <p className="text-sm text-gray-600 dark:text-gray-400">“{job.description}”</p>}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Eligible technicians</legend>
          {options.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              No Active technician has this skill, serves {job.areaName}, and is free at this time. Ask the customer to
              reschedule, or vet a technician for this area.
            </p>
          ) : (
            options.map((tech) => (
              <label
                key={tech.id}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm",
                  choice === tech.id
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                    : "border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900",
                )}
              >
                <input
                  type="radio"
                  name="technician"
                  value={tech.id}
                  checked={choice === tech.id}
                  onChange={() => setChoice(tech.id)}
                  className="size-4 accent-blue-600"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{tech.name}</span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {tech.isHomeArea ? "Home barangay" : "Serves this barangay"} · {tech.jobsThisWeek} job
                    {tech.jobsThisWeek === 1 ? "" : "s"} this week
                  </span>
                </span>
              </label>
            ))
          )}
        </fieldset>

        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">History</h3>
          <ol className="flex flex-col gap-2 border-l border-gray-200 pl-4 text-sm dark:border-gray-800">
            {job.history.map((entry) => (
              <li key={`${entry.at}-${entry.to}`} className="flex flex-col">
                <span className="font-medium">{jobStatusLabel[entry.to]}</span>
                <span className="text-gray-500 dark:text-gray-400">
                  {formatDateTime(entry.at)} · {entry.actorName}
                  {entry.note ? ` · ${entry.note}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Modal>
  );
}
