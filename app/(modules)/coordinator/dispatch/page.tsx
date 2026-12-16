import type { Metadata } from "next";
import { SampleDataNotice } from "@/components/ui";
import { getDispatchData } from "@/lib/dispatch-board";
import { mockUserByRole } from "@/lib/mock-data";
import { DispatchBoard } from "./dispatch-board";

export const metadata: Metadata = { title: "Dispatch" };

export default function DispatchPage() {
  // The signed-in coordinator replaces the sample one when FF-13 wires the session into pages.
  const coordinator = mockUserByRole.coordinator;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dispatch</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Jobs that automatic dispatch could not place. Assign or reassign a technician by hand.
          </p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      <DispatchBoard initialData={getDispatchData()} actorName={coordinator.full_name} />
    </>
  );
}
