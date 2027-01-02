import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { cleanSearch, USER_LIST_LIMIT } from "@/lib/admin-users";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";
import type { Role } from "@/types";
import { CreateAccountForm } from "./create-account-form";
import { UsersTable, type AdminUserRow } from "./users-table";

export const metadata: Metadata = { title: "Users" };

/** FF-85 (REQ-ADM-01): the Admin lists, searches, creates, and manages accounts. Live data. */
export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Search accounts, change roles, and deactivate or reactivate them. Every change is recorded in the audit log.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-gray-600 dark:text-gray-400">Loading users…</p>}>
        <UsersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UsersContent({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const me = await getCurrentUser();
  if (me?.role !== "admin") redirect("/login?next=/admin/users");

  const query = cleanSearch((await searchParams).q);
  const supabase = await createClient();
  // RLS lets Coordinators and Admins read every profile and role (0001).
  let request = supabase
    .from("profiles")
    // Two foreign keys link user_roles to profiles (user_id, assigned_by); name the owner one.
    .select("id, full_name, email, is_active, created_at, user_roles!user_roles_user_id_fkey(role)")
    .order("created_at", { ascending: false })
    .limit(USER_LIST_LIMIT);
  if (query) request = request.or(`full_name.ilike."%${query}%",email.ilike."%${query}%"`);
  const { data, error } = await request;

  const rows: AdminUserRow[] = (data ?? []).map((p) => {
    const roleRel = p.user_roles as { role: Role } | { role: Role }[] | null;
    const role = Array.isArray(roleRel) ? roleRel[0]?.role : roleRel?.role;
    return {
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      role: role ?? "customer",
      isActive: p.is_active,
      createdAt: p.created_at,
      isSelf: p.id === me.id,
    };
  });

  return (
    <>
      <Card title="Create a staff account" description="Coordinators and Admins. Technicians join through the application and vetting flow.">
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <CreateAccountForm />
        </div>
      </Card>

      <section className="flex flex-col gap-3" aria-labelledby="user-list-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="user-list-heading" className="text-lg font-semibold">
            Accounts
          </h2>
          <form role="search" action="/admin/users" className="flex w-full gap-2 sm:w-auto">
            <label htmlFor="q" className="sr-only">
              Search by name or email
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={query}
              maxLength={80}
              placeholder="Search name or email"
              className="h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-64 dark:border-gray-700 dark:bg-gray-950"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Search
            </button>
          </form>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            Accounts could not be loaded. Please refresh the page.
          </p>
        ) : (
          <>
            <UsersTable rows={rows} />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {rows.length === USER_LIST_LIMIT
                ? `Showing the newest ${USER_LIST_LIMIT} accounts. Search to find others.`
                : `${rows.length} account${rows.length === 1 ? "" : "s"}${query ? ` matching "${query}"` : ""}.`}
            </p>
          </>
        )}
      </section>
    </>
  );
}
