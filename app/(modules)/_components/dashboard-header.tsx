import { SampleDataNotice } from "@/components/ui";

/**
 * Greeting at the top of each dashboard. Dashboards still on sample data show the label FF-12
 * requires; pass sample={false} once a dashboard reads live data.
 */
export function DashboardHeader({ title, subtitle, sample = true }: { title: string; subtitle: string; sample?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>
      {sample && <SampleDataNotice className="self-start sm:self-auto" />}
    </div>
  );
}
