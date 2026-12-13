import type { Metadata } from "next";
import { SampleDataNotice } from "@/components/ui";
import { getCatalog } from "@/lib/catalog-data";
import { CatalogBrowser } from "./catalog-browser";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Services</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Fixed upfront prices from vetted local technicians, with a service warranty.
          </p>
        </div>
        <SampleDataNotice className="self-start sm:self-auto" />
      </div>
      <CatalogBrowser categories={getCatalog()} />
    </>
  );
}
