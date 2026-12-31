import { Suspense, type ReactNode } from "react";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { AppShell, UserBadge, UserBadgeSkeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { mockUserByRole } from "@/lib/mock-data";
import { NAV_BY_ROLE, ROLE_LABEL } from "@/lib/navigation";
import { getNotifications } from "@/lib/notify";
import type { Role } from "@/types";

/** Header and navigation for one role's module (FF-10). */
export function RoleShell({ role, action, children }: { role: Role; action?: ReactNode; children: ReactNode }) {
  // The signed-in user replaces the sample one when the notifications table lands (FF-46).
  const recipientId = mockUserByRole[role].id;
  return (
    <AppShell
      title={ROLE_LABEL[role]}
      nav={NAV_BY_ROLE[role]}
      action={action}
      notifications={
        <NotificationBell userId={recipientId} initialNotifications={getNotifications(role, recipientId)} />
      }
      user={
        // getCurrentUser() reads cookies, so only this part waits for the request; the rest stays static.
        <Suspense fallback={<UserBadgeSkeleton />}>
          <CurrentUserBadge role={role} />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

async function CurrentUserBadge({ role }: { role: Role }) {
  let name: string | null = null;
  try {
    name = (await getCurrentUser())?.full_name ?? null;
  } catch {
    // Supabase unreachable: fall back to the sample user below.
  }
  // Without a session (before the FF-13 route guards), show the sample user for this role.
  return <UserBadge name={name ?? mockUserByRole[role].full_name} />;
}
