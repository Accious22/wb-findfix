"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DASHBOARD_BY_ROLE, getCurrentUser } from "@/lib/auth";
import { isValidPhone, normalizePhone } from "@/lib/auth-validation";
import { createClient } from "@/lib/supabase-server";

export type ProfileFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: { full_name?: string; phone?: string; area_id?: string };
  /** What the user submitted (or saved), so the form keeps it after submit. */
  values?: { full_name: string; phone: string; area_id: string };
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saves the signed-in user's name, phone, and barangay (REQ-AUTH-03).
 * The action checks the session itself (it never trusts the proxy or the client), and RLS
 * plus column grants allow only full_name, phone, and area_id on the user's own row.
 */
export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login?next=/profile");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phoneRaw = String(formData.get("phone") ?? "").trim();
  const hasAreaField = formData.has("area_id");
  const areaIdRaw = hasAreaField ? String(formData.get("area_id") ?? "").trim() : (currentUser.area_id ?? "");
  const values = { full_name: fullName, phone: phoneRaw, area_id: areaIdRaw };

  const fieldErrors: ProfileFormState["fieldErrors"] = {};
  if (fullName.length < 1 || fullName.length > 120) {
    fieldErrors.full_name = "Enter your name (up to 120 characters).";
  }
  if (phoneRaw && !isValidPhone(phoneRaw)) {
    fieldErrors.phone = "Enter a mobile number like 0917 123 4567.";
  }
  if (hasAreaField && areaIdRaw && !UUID_PATTERN.test(areaIdRaw)) {
    fieldErrors.area_id = "Choose a barangay from the list.";
  }
  if (fieldErrors.full_name || fieldErrors.phone || fieldErrors.area_id) {
    return { status: "error", fieldErrors, values };
  }

  const supabase = await createClient();

  if (hasAreaField && areaIdRaw && areaIdRaw !== currentUser.area_id) {
    const { data: area } = await supabase
      .from("service_areas")
      .select("id")
      .eq("id", areaIdRaw)
      .eq("is_active", true)
      .maybeSingle();
    if (!area) {
      return { status: "error", fieldErrors: { area_id: "Choose an active barangay from the list." }, values };
    }
  }

  const normalizedPhone = phoneRaw ? normalizePhone(phoneRaw) : null;
  const updatePayload: { full_name: string; phone: string | null; area_id?: string | null } = {
    full_name: fullName,
    phone: normalizedPhone,
  };
  if (hasAreaField) updatePayload.area_id = areaIdRaw || null;

  const { error } = await supabase.from("profiles").update(updatePayload).eq("id", currentUser.id);

  if (error) {
    return { status: "error", message: "Your profile could not be saved. Try again.", values };
  }

  revalidatePath("/profile");
  revalidatePath(DASHBOARD_BY_ROLE[currentUser.role]);
  return {
    status: "saved",
    message: "Profile saved.",
    values: { full_name: fullName, phone: normalizedPhone ?? "", area_id: areaIdRaw },
  };
}
