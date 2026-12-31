"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileFormState } from "./actions";

type Area = { id: string; name: string; city: string };

const initialState: ProfileFormState = { status: "idle" };

const inputClass =
  "mt-1 block min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 aria-invalid:border-red-600 disabled:bg-gray-100 disabled:text-gray-500 dark:border-gray-600 dark:bg-gray-950 dark:aria-invalid:border-red-400 dark:disabled:bg-gray-800 dark:disabled:text-gray-400";

export function ProfileForm({
  fullName,
  email,
  phone,
  areaId,
  areas,
}: {
  fullName: string;
  email: string;
  phone: string | null;
  areaId: string | null;
  areas: Area[];
}) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);
  const savedArea = state.values?.area_id ?? areaId ?? "";
  const errors = state.fieldErrors ?? {};
  const hasAreas = areas.length > 0;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium">
          Full name
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={state.values?.full_name ?? fullName}
          aria-invalid={Boolean(errors.full_name)}
          aria-describedby={errors.full_name ? "full_name-error" : undefined}
          className={inputClass}
        />
        {errors.full_name && (
          <p id="full_name-error" role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
            {errors.full_name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input id="email" type="email" value={email} disabled className={inputClass} aria-describedby="email-hint" />
        <p id="email-hint" className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Your email cannot be changed here.
        </p>
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium">
          Phone
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0917 123 4567"
          maxLength={20}
          defaultValue={state.values?.phone ?? phone ?? ""}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
          className={inputClass}
        />
        {errors.phone ? (
          <p id="phone-error" role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
            {errors.phone}
          </p>
        ) : (
          <p id="phone-hint" className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Philippine mobile number, saved as +639XXXXXXXXX.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="area_id" className="block text-sm font-medium">
          Barangay
        </label>
        <select
          id="area_id"
          name="area_id"
          // React resets the form after each submit, and a select falls back to the option it was
          // mounted with. The key remounts it so that option is the one just submitted.
          key={savedArea}
          defaultValue={savedArea}
          disabled={!hasAreas}
          aria-invalid={Boolean(errors.area_id)}
          aria-describedby={errors.area_id ? "area-error" : "area-hint"}
          className={inputClass}
        >
          <option value="">Select your barangay</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}, {a.city}
            </option>
          ))}
        </select>
        {errors.area_id ? (
          <p id="area-error" role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
            {errors.area_id}
          </p>
        ) : (
          <p id="area-hint" className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {hasAreas
              ? "Optional. Used as your default service area."
              : "No service areas are available yet."}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-blue-700 px-5 font-medium text-white hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p
          role="status"
          aria-live="polite"
          className={state.status === "error" ? "text-sm text-red-700 dark:text-red-400" : "text-sm text-green-800 dark:text-green-400"}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}
