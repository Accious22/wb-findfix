import type { ReactNode } from "react";
import { RoleShell } from "../_components/role-shell";

export default function TechnicianLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="technician">{children}</RoleShell>;
}
