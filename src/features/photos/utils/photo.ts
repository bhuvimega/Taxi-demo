// features/photos/utils/photo.ts: driver and vehicle photos: reading the API's links and wording what goes wrong.
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { isObj, str } from "@/shared/utils/pick";

/** A photo link from the API: https only, otherwise "" (no photo). */
export const readPhotoUrl = (v: unknown) => {
  const url = str(v) ?? "";
  return /^https:\/\//i.test(url) ? url : "";
};

/** The `photoUrl` of a driver or vehicle record. */
export const photoOf = (record: unknown) => readPhotoUrl(isObj(record) ? record.photoUrl : null);

/** "Ravi Kumar" -> "RK": the first letters of the first and last words. */
export function driverInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => [...w][0].toUpperCase()).join("");
}

/** What a failed save says. A 503 means storage is off: nothing was saved. */
export const photoError = (e: unknown) =>
  isApiError(e) && e.status === 503 ? "Photo upload is not available right now. Please try again later." : errorMessage(e);
