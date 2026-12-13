import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RoleShell } from "@/app/(modules)/_components/role-shell";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "My profile" };

/** FF-13 / REQ-AUTH-03: every signed-in user views and edits their own profile. */
export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-10">
          <h1 className="text-2xl font-semibold">My profile</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Loading your profile…</p>
        </main>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const user = await getCurrentUser();
  // The proxy already redirects signed-out users; this check keeps the page safe on its own.
  if (!user) redirect("/login?next=/profile");

  const supabase = await createClient();
  const { data: areas } = await supabase
    .from("service_areas")
    .select("id, name, city")
    .eq("is_active", true)
    .order("city", { ascending: true })
    .order("name", { ascending: true });

  return (
    <RoleShell role={user.role}>
      <div className="mx-auto w-full max-w-lg">
        <h1 className="text-2xl font-semibold tracking-tight">My profile</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Update your name, mobile number, and barangay.
        </p>
        <div className="mt-6">
          <ProfileForm
            fullName={user.full_name}
            email={user.email}
            phone={user.phone}
            areaId={user.area_id}
            areas={areas ?? []}
          />
        </div>
      </div>
    </RoleShell>
  );
}
