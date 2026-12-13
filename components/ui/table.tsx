import type { Key, ReactNode } from "react";
import { cn } from "./cn";

export type TableColumn<T> = {
  key: string;
  header: string;
  /** Returns the cell content. Defaults to row[key]. */
  render?: (row: T) => ReactNode;
  align?: "left" | "right";
  className?: string;
};

export type TableProps<T> = {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => Key;
  caption?: string;
  emptyMessage?: string;
};

/** Data table. Scrolls sideways on narrow screens instead of squeezing columns. */
export function Table<T>({ columns, rows, rowKey, caption, emptyMessage = "Nothing to show yet." }: TableProps<T>) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-gray-50 text-gray-600 dark:bg-gray-900 dark:text-gray-400">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn("px-4 py-3 font-medium", column.align === "right" && "text-right", column.className)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-gray-50 dark:hover:bg-gray-900/50">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn("px-4 py-3", column.align === "right" && "text-right", column.className)}
                  >
                    {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
