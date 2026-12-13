import { SampleDataNotice } from "@/components/ui";

/** Greeting at the top of each dashboard, with the sample-data label FF-12 requires. */
export function DashboardHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>
      <SampleDataNotice className="self-start sm:self-auto" />
    </div>
  );
}
