// BROWSER service for photos. The vendor calls with the mobile OTP login (the default scope), the driver with the driver portal's.
import { gocabxi } from "@/shared/api/gocabxi-client";
import { ApiError } from "@/shared/api/api-error";
import type { AuthScope } from "@/shared/auth/token-store";
import { GOCABXI_API } from "@/shared/endpoints";

/** PUT multipart/form-data with the one field "file": the browser sets the Content-Type. */
export const savePhoto = (path: string, file: File, scope: AuthScope) =>
  gocabxi.upload<unknown>(path, { file }, { method: "PUT", scope });

/** The signed-in driver's photo link; null when there is none (the API answers 404). */
export const getMyPhoto = async (signal?: AbortSignal) => {
  try {
    return await gocabxi.get<unknown>(GOCABXI_API.myPhoto, { scope: "driver", signal });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
};

export const removeMyPhoto = () => gocabxi.delete<unknown>(GOCABXI_API.myPhoto, { scope: "driver" });
