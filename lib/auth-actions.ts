"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

/** Signs the user out and returns them to the login page. */
export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Even if Supabase can't be reached, send the user to login; the session cookie is cleared there on next sign-in.
  }
  redirect("/login");
}
