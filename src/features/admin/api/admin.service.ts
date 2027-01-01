// BROWSER service for the admin panel.
// Every call goes directly to the GoCabxi API. Data calls use scope "admin", so the client adds the admin's
// token, renews it once on a 401 and opens the admin login page if that fails.
import { GOCABXI_API } from "@/shared/endpoints";
import { ApiError } from "@/shared/api/api-error";
import { gocabxi } from "@/shared/api/gocabxi-client";
import { endSession } from "@/shared/auth/end-session";
import { tokens } from "@/shared/auth/token-store";
import { pickTokens, readUser } from "@/shared/auth/tokens";
import type { QueryParams } from "@/shared/types/api.types";

export const adminGet = (
  path: string,
  query?: QueryParams,
  signal?: AbortSignal,
) => gocabxi.get<unknown>(path, { scope: "admin", query, signal });

/** A printable page or a CSV, fetched with the admin's token (the token is never put in an address). */
export const adminFile = (path: string) =>
  gocabxi.get<Blob>(path, { scope: "admin", responseType: "blob" });

/** Public health checks (GET /health, GET /health/ready): no token is sent. */
export const healthGet = (path: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(path, { scope: "none", signal });

export const adminPost = (path: string, body?: unknown) =>
  gocabxi.post<unknown>(path, body ?? {}, { scope: "admin" });

export const adminPut = (path: string, body: unknown) =>
  gocabxi.put<unknown>(path, body, { scope: "admin" });

export const adminPatch = (path: string, body: unknown) =>
  gocabxi.patch<unknown>(path, body, { scope: "admin" });

export const adminDelete = (path: string) =>
  gocabxi.delete<unknown>(path, { scope: "admin" });

/**
 * POST /auth/login with email/mobile + password, directly on the GoCabxi API.
 * Then asks the API itself whether this account may use admin calls (GET /admin/settings);
 * we never guess from role names. Only an admin's tokens are kept.
 */
export async function adminLogin(identifier: string, password: string) {
  const data = await gocabxi.post<unknown>(
    GOCABXI_API.auth.login,
    { identifier, password },
    { scope: "none" },
  );
  const pair = pickTokens(data);
  if (!pair)
    throw new ApiError(
      502,
      "Signed in, but the answer could not be read. Please try again.",
    );

  try {
    await gocabxi.get(GOCABXI_API.admin.settings, {
      scope: "none",
      headers: { Authorization: `Bearer ${pair.access}` },
    });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      // Not an admin: end the login we just made so its refresh token is not left valid.
      await gocabxi
        .post(
          GOCABXI_API.auth.logout,
          { refreshToken: pair.refresh },
          { scope: "none" },
        )
        .catch(() => null);
      throw new ApiError(403, "This account does not have admin access.");
    }
    throw e;
  }

  tokens.set("admin", pair);
  return { ok: true, user: readUser(data) };
}

/** Ends the admin session (POST /auth/logout, then forgets the admin tokens). Never throws. */
export const adminLogout = () => endSession("admin");
