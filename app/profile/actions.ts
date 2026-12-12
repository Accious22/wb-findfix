"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export type ProfileFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: { full_name?: string; phone?: string };
  /** What the user submitted, so the form keeps it after a failed save. */
  values?: { full_name: string; phone: string };
};

const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;

/**
 * Saves the signed-in user's name and phone (REQ-AUTH-03).
 * The action checks the session itself (it never trusts the proxy or the client), and RLS
 * plus column grants allow only full_name, phone, and area_id on the user's own row.
 */
export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phoneRaw = String(formData.get("phone") ?? "").trim();

  const fieldErrors: ProfileFormState["fieldErrors"] = {};
  if (fullName.length < 1 || fullName.length > 120) fieldErrors.full_name = "Enter your name (up to 120 characters).";
  if (phoneRaw && !PHONE_PATTERN.test(phoneRaw)) fieldErrors.phone = "Enter a valid phone number, for example 0917 123 4567.";
  if (fieldErrors.full_name || fieldErrors.phone) return { status: "error", fieldErrors, values: { full_name: fullName, phone: phoneRaw } };

  // Barangay (area_id) is saved once the service_areas table exists (FF-14).
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phoneRaw || null })
    .eq("id", user.id);

  if (error) return { status: "error", message: "Your profile could not be saved. Try again.", values: { full_name: fullName, phone: phoneRaw } };
  return { status: "saved", message: "Profile saved.", values: { full_name: fullName, phone: phoneRaw } };
}
