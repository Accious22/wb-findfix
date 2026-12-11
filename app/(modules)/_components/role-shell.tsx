import type { ReactNode } from "react";
import { AppShell } from "@/components/ui";
import { mockUserByRole } from "@/lib/mock-data";
import { NAV_BY_ROLE, ROLE_LABEL } from "@/lib/navigation";
import type { Role } from "@/types";

/**
 * Header and navigation for one role's module. Shows the sample user for that role until
 * pages read the signed-in user (route guards and profile come in FF-13).
 */
export function RoleShell({ role, action, children }: { role: Role; action?: ReactNode; children: ReactNode }) {
  return (
    <AppShell title={ROLE_LABEL[role]} nav={NAV_BY_ROLE[role]} userName={mockUserByRole[role].full_name} action={action}>
      {children}
    </AppShell>
  );
}
