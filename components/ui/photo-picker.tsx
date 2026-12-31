"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { MAX_PHOTOS, PHOTO_TYPES, photoError, shrinkPhoto } from "@/lib/photos";
import { cn } from "./cn";

export type PickedPhoto = {
  id: string;
  /** Object URL for the preview. */
  url: string;
  name: string;
  /** The shrunk copy to upload, without the original's metadata. */
  file: Blob;
};

export type PhotoPickerProps = {
  label: string;
  hint?: string;
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  disabled?: boolean;
};

/** Up to 3 photos with previews. Checks type and size, then shrinks each photo before upload. */
export function PhotoPicker({ label, hint, photos, onChange, disabled = false }: PhotoPickerProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const full = photos.length >= MAX_PHOTOS;

  // Free the previews when the picker goes away.
  useEffect(() => {
    const created = urls.current;
    return () => {
      created.forEach((url) => URL.revokeObjectURL(url));
      created.clear();
    };
  }, []);

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    // Lets the customer pick the same file again after removing it.
    event.target.value = "";
    if (chosen.length === 0) return;

    setBusy(true);
    const room = MAX_PHOTOS - photos.length;
    const problems: string[] = [];
    const added: PickedPhoto[] = [];
    for (const file of chosen.slice(0, room)) {
      const problem = await photoError(file, file.name);
      if (problem) {
        problems.push(problem);
        continue;
      }
      try {
        const small = await shrinkPhoto(file);
        const url = URL.createObjectURL(small);
        urls.current.add(url);
        added.push({ id: url, url, name: file.name, file: small });
      } catch {
        problems.push(`${file.name} could not be opened. Try another photo.`);
      }
    }
    if (chosen.length > room) problems.push(`Only ${MAX_PHOTOS} photos can be added.`);
    setError(problems.join(" "));
    setBusy(false);
    if (added.length > 0) onChange([...photos, ...added]);
  }

  function remove(photo: PickedPhoto) {
    URL.revokeObjectURL(photo.url);
    urls.current.delete(photo.url);
    setError("");
    onChange(photos.filter((p) => p.id !== photo.id));
    // The remove button is gone, so keep the keyboard focus in the picker.
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <p id={`${id}-label`} className="text-sm font-medium">
        {label}
      </p>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, index) => (
          <div key={photo.id} className="relative">
            <Image
              src={photo.url}
              alt={`Photo ${index + 1}: ${photo.name}`}
              width={96}
              height={96}
              unoptimized
              className="size-24 rounded-xl border border-gray-200 object-cover dark:border-gray-800"
            />
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => remove(photo)}
              aria-label={`Remove photo ${index + 1}`}
              className="group absolute -top-3 -right-3 flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
            >
              <span
                aria-hidden="true"
                className="flex size-7 items-center justify-center rounded-full bg-gray-900 text-base leading-none text-white group-hover:bg-red-600 dark:bg-white dark:text-gray-900"
              >
                ×
              </span>
            </button>
          </div>
        ))}
        <label
          className={cn(
            "flex size-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 text-center text-xs font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600 dark:border-gray-700",
            full || disabled || busy ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-900",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={PHOTO_TYPES.join(",")}
            // aria-disabled keeps the input focusable after the last photo is added or removed.
            aria-disabled={full || disabled || busy}
            onClick={(e) => {
              if (full || disabled || busy) e.preventDefault();
            }}
            onChange={add}
            aria-labelledby={`${id}-label ${id}-add`}
            aria-describedby={`${id}-hint`}
            className="sr-only"
          />
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
          <span id={`${id}-add`}>{busy ? "Adding…" : full ? `${MAX_PHOTOS} of ${MAX_PHOTOS}` : "Add photo"}</span>
        </label>
      </div>
      <p id={`${id}-hint`} className="text-xs text-gray-500 dark:text-gray-400">
        Up to {MAX_PHOTOS} photos. JPG, PNG, or WebP, up to 5 MB each.{hint ? ` ${hint}` : ""}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
