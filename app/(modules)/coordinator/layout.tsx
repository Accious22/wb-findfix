import type { ReactNode } from "react";
import { RoleShell } from "../_components/role-shell";

export default function CoordinatorLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="coordinator">{children}</RoleShell>;
}
