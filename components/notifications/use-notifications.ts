"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { NotificationItem } from "@/lib/notify";
import type { Id, Timestamp } from "@/types";

/**
 * Read state for the signed-in user's notifications (FF-42).
 *
 * The notifications table does not exist yet (FF-46), so what the user marks as read is kept in
 * this browser's localStorage, per user. It survives a reload and stays in step across tabs. When
 * FF-46 lands, replace this file with an update of notifications.read_at plus its Realtime
 * subscription; the bell only uses what useNotifications() returns.
 */

type ReadMarks = Record<Id, Timestamp>;

const storageKey = (userId: Id) => `findfix:notifications-read:${userId}`;

const listeners = new Set<() => void>();
// Used when localStorage is blocked, so marking as read still works until the page reloads.
const fallback = new Map<string, string>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // "storage" fires only in the other tabs of this browser.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readRaw(key: string): string {
  const inMemory = fallback.get(key);
  if (inMemory !== undefined) return inMemory;
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeRaw(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    fallback.set(key, value);
  }
  listeners.forEach((listener) => listener());
}

function parseMarks(raw: string | null): ReadMarks {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as ReadMarks) : {};
  } catch {
    return {};
  }
}

const notLoadedOnServer = () => null;

export function useNotifications(userId: Id, initial: NotificationItem[]) {
  const key = storageKey(userId);
  // Null on the server and during hydration: the read marks are only known in the browser.
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), notLoadedOnServer);

  const notifications = useMemo(() => {
    const marks = parseMarks(raw);
    return initial.map((item) => (item.read_at ? item : { ...item, read_at: marks[item.id] ?? null }));
  }, [initial, raw]);

  const markAsRead = useCallback(
    (ids: Id[]) => {
      if (ids.length === 0) return;
      const at = new Date().toISOString();
      const marks = parseMarks(readRaw(key));
      writeRaw(key, JSON.stringify({ ...Object.fromEntries(ids.map((id) => [id, at])), ...marks }));
    },
    [key],
  );

  return {
    notifications,
    /** Null until the read marks are loaded, so the badge never flashes a wrong number. */
    unreadCount: raw === null ? null : notifications.filter((item) => !item.read_at).length,
    markAsRead,
  };
}
