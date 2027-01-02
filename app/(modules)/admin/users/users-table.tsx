"use client";

import { useActionState } from "react";
import { Button, StatusBadge, Table, type TableColumn } from "@/components/ui";
import { ROLES } from "@/lib/admin-users";
import { ROLE_LABEL } from "@/lib/navigation";
import { formatDate } from "@/lib/utils";
import type { Role } from "@/types";
import { changeRole, setAccountActive, type ActionResult } from "./actions";

export type AdminUserRow = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  isSelf: boolean;
};

const idle: ActionResult = { status: "idle" };

function Feedback({ state }: { state: ActionResult }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={state.status === "error" ? "text-xs text-red-700 dark:text-red-400" : "text-xs text-green-700 dark:text-green-400"}
    >
      {state.message}
    </p>
  );
}

/** Role picker for one account (REQ-ADM-02). Audited as role_change. */
function RoleControl({ row }: { row: AdminUserRow }) {
  const [state, action, pending] = useActionState(changeRole, idle);
  if (row.isSelf) return <span>{ROLE_LABEL[row.role]} (you)</span>;
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="userId" value={row.id} />
      <div className="flex items-center gap-2">
        <label htmlFor={`role-${row.id}`} className="sr-only">
          Role for {row.fullName}
        </label>
        <select
          id={`role-${row.id}`}
          name="role"
          defaultValue={row.role}
          key={row.role}
          className="h-11 rounded-lg border border-gray-300 bg-white px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-700 dark:bg-gray-950"
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABEL[role]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="secondary" disabled={pending} aria-label={`Save role for ${row.fullName}`}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** Deactivate or reactivate one account (REQ-ADM-01). Audited as account_status_change. */
function StatusControl({ row }: { row: AdminUserRow }) {
  const [state, action, pending] = useActionState(setAccountActive, idle);
  if (row.isSelf) return null;
  const confirmText = row.isActive
    ? `Deactivate ${row.fullName}? They will be signed out of everything and cannot sign in.`
    : `Reactivate ${row.fullName}?`;
  return (
    <form
      action={action}
      className="flex flex-col items-end gap-1"
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
    >
      <input type="hidden" name="userId" value={row.id} />
      <input type="hidden" name="active" value={row.isActive ? "false" : "true"} />
      <Button type="submit" variant={row.isActive ? "danger" : "secondary"} disabled={pending} aria-label={`${row.isActive ? "Deactivate" : "Reactivate"} ${row.fullName}`}>
        {pending ? "Saving…" : row.isActive ? "Deactivate" : "Reactivate"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

const columns: TableColumn<AdminUserRow>[] = [
  {
    key: "fullName",
    header: "Name",
    render: (row) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.fullName}</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">{row.email}</span>
      </div>
    ),
  },
  { key: "role", header: "Role", render: (row) => <RoleControl row={row} /> },
  {
    key: "isActive",
    header: "Status",
    render: (row) => <StatusBadge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "Active" : "Deactivated"}</StatusBadge>,
  },
  { key: "createdAt", header: "Joined", render: (row) => formatDate(row.createdAt) },
  { key: "actions", header: "Actions", align: "right", render: (row) => <StatusControl row={row} /> },
];

export function UsersTable({ rows }: { rows: AdminUserRow[] }) {
  return <Table caption="Accounts" columns={columns} rows={rows} rowKey={(row) => row.id} emptyMessage="No accounts match this search." />;
}
