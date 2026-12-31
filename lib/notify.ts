/**
 * In-app notification helpers (FF-42, REQ-NTF-01, SRS Section 3.10).
 *
 * Reads lib/mock-notifications.ts until the notifications table lands (FF-46). Like the other read
 * helpers, it takes the user's ID and returns only that user's rows, the same rule RLS enforces.
 */

import { mockNotifications } from "@/lib/mock-notifications";
import { DASHBOARD_BY_ROLE } from "@/lib/roles";
import type { Id, Notification, Role } from "@/types";

export type NotificationItem = Notification & {
  /** The job's page in the reader's own module, or null when the notification is not about a job. */
  href: string | null;
};

/** The user's own notifications, newest first, each with a link to its job. */
export function getNotifications(role: Role, recipientId: Id): NotificationItem[] {
  return mockNotifications
    .filter((notification) => notification.recipient_id === recipientId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((notification) => ({ ...notification, href: jobHref(role, notification.job_id) }));
}

function jobHref(role: Role, jobId: Id | null): string | null {
  return jobId ? `${DASHBOARD_BY_ROLE[role]}/jobs/${encodeURIComponent(jobId)}` : null;
}
