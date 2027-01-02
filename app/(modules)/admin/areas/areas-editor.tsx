"use client";

import { Card, Input, Select, StatusBadge } from "@/components/ui";
import { ActionForm } from "../_components/action-form";
import { addNeighbor, removeNeighbor, saveArea, setAreaActive } from "./actions";

export type AdminArea = { id: string; name: string; city: string; is_active: boolean; neighborIds: string[] };

function AreaRow({ area, all }: { area: AdminArea; all: AdminArea[] }) {
  const byId = new Map(all.map((a) => [a.id, a]));
  const candidates = all.filter((a) => a.id !== area.id && !area.neighborIds.includes(a.id));
  return (
    <details className="rounded-lg border border-gray-200 dark:border-gray-800">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        <span className="font-medium">{area.name}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">{area.city}</span>
        <StatusBadge tone={area.is_active ? "success" : "neutral"}>{area.is_active ? "Active" : "Inactive"}</StatusBadge>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {area.neighborIds.length} neighbor{area.neighborIds.length === 1 ? "" : "s"}
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-gray-200 p-3 dark:border-gray-800">
        <ActionForm action={saveArea} hidden={{ id: area.id }} submitLabel="Save barangay">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="name" id={`area-name-${area.id}`} label="Barangay" required maxLength={100} defaultValue={area.name} />
            <Input name="city" id={`area-city-${area.id}`} label="City" required maxLength={100} defaultValue={area.city} />
          </div>
        </ActionForm>
        <ActionForm
          action={setAreaActive}
          hidden={{ id: area.id, active: area.is_active ? "false" : "true" }}
          submitLabel={area.is_active ? "Deactivate" : "Reactivate"}
          variant={area.is_active ? "danger" : "secondary"}
          confirm={area.is_active ? `Deactivate ${area.name}? Customers there can no longer book. Existing bookings are not affected.` : undefined}
        />

        <h4 className="font-medium">Neighbors</h4>
        {area.neighborIds.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-400">None yet.</p>}
        <ul className="flex flex-col gap-2">
          {area.neighborIds.map((id) => (
            <li key={id} className="flex flex-wrap items-center gap-3">
              <span>{byId.get(id)?.name ?? "Unknown barangay"}</span>
              <ActionForm
                action={removeNeighbor}
                hidden={{ areaId: area.id, neighborId: id }}
                submitLabel={`Remove ${byId.get(id)?.name ?? "neighbor"}`}
                confirm={`Remove ${byId.get(id)?.name ?? "this barangay"} as a neighbor of ${area.name} (both ways)?`}
                variant="ghost"
                className="flex items-center gap-3"
              />
            </li>
          ))}
        </ul>
        {candidates.length > 0 && (
          <ActionForm action={addNeighbor} hidden={{ areaId: area.id }} submitLabel="Add neighbor">
            <Select
              name="neighborId"
              id={`neighbor-${area.id}`}
              label="Neighboring barangay"
              options={[
                { value: "", label: "Choose a barangay" },
                ...candidates.map((a) => ({ value: a.id, label: `${a.name}, ${a.city}` })),
              ]}
              defaultValue=""
            />
          </ActionForm>
        )}
      </div>
    </details>
  );
}

export function AreasEditor({ areas }: { areas: AdminArea[] }) {
  return (
    <div className="flex flex-col gap-6">
      <Card title="Add a barangay">
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ActionForm action={saveArea} submitLabel="Add barangay">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input name="name" id="new-area-name" label="Barangay" required maxLength={100} />
              <Input name="city" id="new-area-city" label="City" required maxLength={100} defaultValue="Cabuyao" />
            </div>
          </ActionForm>
        </div>
      </Card>
      <section className="flex flex-col gap-3" aria-labelledby="areas-heading">
        <h2 id="areas-heading" className="text-lg font-semibold">
          Barangays ({areas.length})
        </h2>
        {areas.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-400">No barangays yet. Run supabase/seed.sql or add one above.</p>}
        {areas.map((area) => (
          <AreaRow key={area.id} area={area} all={areas} />
        ))}
      </section>
    </div>
  );
}
