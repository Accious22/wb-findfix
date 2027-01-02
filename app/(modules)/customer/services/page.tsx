import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog-data";
import { LoadError, requireCustomer } from "../_components/customer-user";
import { CatalogBrowser } from "./catalog-browser";

export const metadata: Metadata = { title: "Services" };

/** FF-19, FF-23 (REQ-CUS-01): the live service catalog. */
export default function ServicesPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Services</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Fixed upfront prices from vetted local technicians, with a service warranty.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-gray-500 dark:text-gray-400">Loading services…</p>}>
        <ServicesContent />
      </Suspense>
    </>
  );
}

async function ServicesContent() {
  await requireCustomer("/customer/services");
  const catalog = await getCatalog();
  if (!catalog) return <LoadError what="Services" />;
  return <CatalogBrowser categories={catalog.categories} />;
}
