import type { Metadata } from "next";
import { SampleDataNotice } from "@/components/ui";
import { getPropertiesWithJobs } from "@/lib/properties";
import { currentSubscriberId } from "@/lib/subscriptions";
import { PropertyList } from "./property-list";

export const metadata: Metadata = { title: "Properties" };

export default function PropertiesPage() {
  // The sample landlord, as on the maintenance plan screens, until sessions reach these pages.
  const properties = getPropertiesWithJobs(currentSubscriberId());

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Properties</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Your properties and units, with every job at each one.</p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      <PropertyList properties={properties} />
    </>
  );
}
