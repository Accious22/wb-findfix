"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { cn, SampleDataNotice } from "@/components/ui";
import { formatManilaDateTime } from "@/lib/manila-time";
import type { NotificationItem } from "@/lib/notify";
import type { Id } from "@/types";
import { useNotifications } from "./use-notifications";

const focusRing = "focus-visible:outline-2 focus-visible:outline-blue-600";

export type NotificationBellProps = {
  userId: Id;
  /** The user's own notifications, newest first. */
  initialNotifications: NotificationItem[];
};

/** Bell with the unread count; opens the list of notifications (FF-42, REQ-NTF-01). */
export function NotificationBell({ userId, initialNotifications }: NotificationBellProps) {
  const { notifications, unreadCount, markAsRead } = useNotifications(userId, initialNotifications);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const panelId = useId();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      bellRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const unread = unreadCount ?? 0;

  return (
    // On phones the panel spans the header (its nearest positioned parent); from sm up it hangs from the bell.
    <div
      ref={rootRef}
      className="sm:relative"
      onBlur={(event) => {
        // Tabbing out of the panel closes it; a click on empty space inside it has no relatedTarget.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={bellRef}
        type="button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "relative flex size-11 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900",
          focusRing,
        )}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] leading-none font-semibold text-white tabular-nums"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {/* Announces a new count after marking as read; the bell's own label is not read out again. */}
      <span role="status" className="sr-only">
        {open ? `${unread} unread` : ""}
      </span>

      {open && (
        <section
          ref={panelRef}
          id={panelId}
          tabIndex={-1}
          aria-labelledby={titleId}
          className="absolute inset-x-0 top-full z-50 mt-2 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl outline-none sm:right-0 sm:left-auto sm:w-96 dark:border-gray-800 dark:bg-gray-950"
        >
          <header className="flex flex-col gap-2 border-b border-gray-200 p-4 dark:border-gray-800">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 id={titleId} className="font-semibold">
                Notifications
              </h2>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    markAsRead(notifications.filter((item) => !item.read_at).map((item) => item.id));
                    // This button goes away, so keep focus in the panel.
                    panelRef.current?.focus();
                  }}
                  className={cn("-mr-2 min-h-11 rounded-lg px-2 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400", focusRing)}
                >
                  Mark all as read
                </button>
              )}
            </div>
            <SampleDataNotice className="self-start" />
          </header>

          {notifications.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">No notifications yet.</p>
          ) : (
            <ul className="divide-y divide-gray-200 overflow-y-auto dark:divide-gray-800">
              {notifications.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  onOpen={() => {
                    if (!item.read_at) markAsRead([item.id]);
                    setOpen(false);
                  }}
                  onMarkAsRead={() => {
                    markAsRead([item.id]);
                    panelRef.current?.focus();
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function NotificationRow({
  item,
  onOpen,
  onMarkAsRead,
}: {
  item: NotificationItem;
  onOpen: () => void;
  onMarkAsRead: () => void;
}) {
  const unread = !item.read_at;
  const text = (
    <>
      <span className={cn("text-sm", unread ? "font-semibold" : "font-medium text-gray-600 dark:text-gray-400")}>
        {unread && <span className="sr-only">Unread: </span>}
        {item.title}
      </span>
      <span className="text-sm text-gray-600 dark:text-gray-400">{item.body}</span>
      <time dateTime={item.created_at} className="text-xs text-gray-500 dark:text-gray-400">
        {formatManilaDateTime(item.created_at)}
      </time>
    </>
  );
  const textClasses = "flex min-w-0 flex-1 flex-col gap-0.5 py-3 pl-4";

  return (
    <li className={cn("flex items-stretch", unread && "bg-blue-50 dark:bg-blue-950/40")}>
      {item.href ? (
        <Link href={item.href} onClick={onOpen} className={cn(textClasses, "hover:underline focus-visible:-outline-offset-2", focusRing)}>
          {text}
        </Link>
      ) : (
        <div className={textClasses}>{text}</div>
      )}
      {unread ? (
        <button
          type="button"
          onClick={onMarkAsRead}
          aria-label={`Mark as read: ${item.title}`}
          title="Mark as read"
          className={cn("flex w-12 shrink-0 items-center justify-center hover:bg-blue-100 focus-visible:-outline-offset-2 dark:hover:bg-blue-900/50", focusRing)}
        >
          <span aria-hidden="true" className="size-2.5 rounded-full bg-blue-600 dark:bg-blue-400" />
        </button>
      ) : (
        <span aria-hidden="true" className="w-4 shrink-0" />
      )}
    </li>
  );
}
