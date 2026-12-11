import type { ReactNode } from "react";
import { RoleShell } from "../_components/role-shell";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="customer">{children}</RoleShell>;
}
