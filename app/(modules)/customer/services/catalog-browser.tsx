"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { buttonClasses, cn, Input } from "@/components/ui";
import type { CatalogCategory } from "@/lib/catalog-data";
import { formatCurrency } from "@/lib/utils";

/** Search box, category chips, and the grouped service cards (FF-05 catalog wireframe). */
export function CatalogBrowser({ categories }: { categories: CatalogCategory[] }) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");

  const visible = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return categories
      .filter((category) => categoryId === "all" || category.id === categoryId)
      .map((category) => ({
        ...category,
        services: category.services.filter((service) => {
          const text = `${service.name} ${service.description} ${category.name}`.toLowerCase();
          return words.every((word) => text.includes(word));
        }),
      }))
      .filter((category) => category.services.length > 0);
  }, [categories, categoryId, query]);

  return (
    <div className="flex flex-col gap-5">
      <Input
        name="search"
        type="search"
        label="Search"
        placeholder="Search services, like aircon or leak"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
      />

      <div role="group" aria-label="Filter by category" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {[{ id: "all", name: "All" }, ...categories].map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={categoryId === category.id}
            onClick={() => setCategoryId(category.id)}
            className={cn(
              "h-10 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
              categoryId === category.id
                ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900",
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          No services match &ldquo;{query}&rdquo;. Try another word or pick All.
        </p>
      ) : (
        visible.map((category) => (
          <section key={category.id} aria-labelledby={`cat-${category.id}`} className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 id={`cat-${category.id}`} className="text-lg font-semibold">
                {category.name}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">{category.description}</p>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.services.map((service) => (
                <li
                  key={service.id}
                  className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="flex flex-1 flex-col gap-1">
                    <h3 className="font-semibold">{service.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{service.description}</p>
                    {service.fromPrice !== null && (
                      <p className="mt-1 text-sm">
                        from <span className="font-semibold">{formatCurrency(service.fromPrice)}</span>
                        <span className="text-gray-500 dark:text-gray-400"> · {service.tierCount} fixed-price options</span>
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/customer/services/${service.id}`}
                    className={buttonClasses({ variant: "secondary", fullWidth: true })}
                  >
                    See prices
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
