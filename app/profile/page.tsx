import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { mockAreas } from "@/lib/mock-data";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "My profile" };

/** FF-13 / REQ-AUTH-03: every signed-in user views and edits their own profile. */
export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold">My profile</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Update your name and phone number.</p>
      <div className="mt-6">
        <Suspense fallback={<p className="text-sm text-gray-600 dark:text-gray-400">Loading your profile…</p>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}

async function ProfileContent() {
  const user = await getCurrentUser();
  // The proxy already redirects signed-out users; this check keeps the page safe on its own.
  if (!user) redirect("/login?next=/profile");

  return (
    <ProfileForm
      fullName={user.full_name}
      email={user.email}
      phone={user.phone}
      areaId={user.area_id}
      // Placeholder list until the service_areas table lands (FF-14).
      areas={mockAreas}
    />
  );
}
