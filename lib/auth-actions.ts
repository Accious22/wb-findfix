"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

/** Signs the user out and returns them to the login page. */
export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    // When Supabase can't revoke the session it also keeps the cookies, so clear this device's session.
    if (error) await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Still send the user to login.
  }
  redirect("/login");
}
