import type { ReactNode } from "react";
import { RoleShell } from "../_components/role-shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="admin">{children}</RoleShell>;
}
