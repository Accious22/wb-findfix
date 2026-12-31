/**
 * Photo rules shared by the screens that take customer photos: the warranty claim (FF-59) and the
 * AI suggestion (FF-60, REQ-AI-01). Up to 3 photos, JPG, PNG, or WebP, up to 5 MB each (SEC-07).
 */

export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoType = (typeof PHOTO_TYPES)[number];

/** Photos are shrunk in the browser to about this size, so three fit in one request. */
export const TARGET_PHOTO_BYTES = 300 * 1024;
const MAX_EDGE_PX = 1280;

/** The real type from the file's first bytes, because a name or a declared type can be wrong. */
export function sniffPhotoType(bytes: Uint8Array): PhotoType | null {
  const has = (offset: number, ...signature: number[]) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (has(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (has(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  // "RIFF" .... "WEBP"
  if (has(0, 0x52, 0x49, 0x46, 0x46) && has(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** Why a photo is refused, or null when its type and size are fine. Runs in the browser and on the server. */
export async function photoError(file: Blob, name = "This photo"): Promise<string | null> {
  if (file.size === 0) return `${name} is empty.`;
  if (file.size > MAX_PHOTO_BYTES) return `${name} is larger than 5 MB.`;
  const type = sniffPhotoType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  return type ? null : `${name} is not a JPG, PNG, or WebP photo.`;
}

/** Checks a set of uploaded photos on the server. Returns the first problem, or null. */
export async function photosError(files: unknown[]): Promise<string | null> {
  if (files.length > MAX_PHOTOS) return `Add up to ${MAX_PHOTOS} photos.`;
  for (const [index, file] of files.entries()) {
    if (!(file instanceof Blob)) return "One of the photos could not be read.";
    const error = await photoError(file, `Photo ${index + 1}`);
    if (error) return error;
  }
  return null;
}

/**
 * Browser only. Redraws a photo as a smaller JPEG. This also drops the metadata a phone adds,
 * such as the GPS position (ETH-02, ETH-03). Throws if the browser cannot read the image.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    let edge = MAX_EDGE_PX;
    let quality = 0.8;
    for (;;) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not available.");
      // JPEG has no transparency; without this a transparent PNG turns black.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!blob) throw new Error("The photo could not be converted.");
      if (blob.size <= TARGET_PHOTO_BYTES || edge < 400) return blob;
      if (quality > 0.6) quality -= 0.1;
      else edge = Math.round(edge * 0.75);
    }
  } finally {
    bitmap.close();
  }
}
