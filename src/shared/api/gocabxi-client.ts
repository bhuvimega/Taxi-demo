// shared/api/gocabxi-client.ts: the browser's client for the GoCabxi API itself (https://api.gocabxi.com/api/v1).
// Docs: https://api.gocabxi.com/api/docs. Built on native fetch (see send() in client.ts).
//
//   gocabxi.get(GOCABXI_API.auth.me)                                     customer token (default scope)
//   gocabxi.post(GOCABXI_API.auth.requestOtp, body, { scope: "none" })   public call, no token
//   gocabxi.get(path, { scope: "admin" })                                admin token
//
// What it does for every call:
//  1. adds "Authorization: Bearer <access token>" for the call's scope (customer or admin)
//  2. on a 401, renews the tokens ONCE with the refresh token and repeats the call
//  3. if renewal is refused, forgets the tokens and (unless redirectOn401: false) opens the login page.
//     Any other renewal failure (no network, server error) keeps the login and is shown as the call's error.
import { GOCABXI_API } from "@/shared/endpoints";
import { GOCABXI_API_BASE_URL } from "@/config/env";
import { syncTokens, tokens, type AuthScope } from "@/shared/auth/token-store";
import { pickTokens, type Tokens } from "@/shared/auth/tokens";
import type { ApiRequest } from "@/shared/types/api.types";
import { ApiError } from "./api-error";
import { createApi, goToLogin, send } from "./client";

const BASE = GOCABXI_API_BASE_URL;

// The API accepts each refresh token only once. If several calls get a 401 at the same moment,
// they must share ONE renewal, or the second would send a used token and be logged out.
// The map does that inside this tab, the browser lock across tabs.
const renewing = new Map<AuthScope, Promise<string | null>>();

/** The login the call was made with has been signed out or replaced meanwhile: nothing to renew or redirect. */
const ENDED = "";

/** The answers that mean "this refresh token is not accepted". */
const REFUSED = [400, 401, 403];

/** Runs the job while no other tab runs one with the same name. Without browser support it just runs. */
const withLock = <T>(name: string, job: () => Promise<T>): Promise<T> =>
  typeof navigator !== "undefined" && navigator.locks ? (navigator.locks.request(name, job) as Promise<T>) : job();

async function renew(scope: AuthScope, used: Tokens | null): Promise<string | null> {
  await syncTokens();
  const current = tokens.get(scope);
  if (!current) return used ? ENDED : null;
  if (used && current.login !== used.login) return ENDED;
  if (used && current.access !== used.access) return current.access; // another tab has already renewed

  let fresh: Tokens | null = null;
  let failure: unknown;
  try {
    const data = await send<unknown>(BASE, GOCABXI_API.auth.refresh, { method: "POST", body: { refreshToken: current.refresh } });
    fresh = pickTokens(data);
    if (!fresh) failure = new ApiError(502, "Your sign-in could not be renewed. Please try again.");
  } catch (e) {
    failure = e;
  }

  // The saved login may have changed while we waited: a logout must stay a logout.
  await syncTokens();
  const saved = tokens.get(scope);
  if (saved?.refresh !== current.refresh) {
    const same = Boolean(saved) && saved?.login === current.login;
    // End the tokens we have just been given, as nothing will use them.
    if (!same && fresh) await send(BASE, GOCABXI_API.auth.logout, { method: "POST", body: { refreshToken: fresh.refresh } }).catch(() => null);
    return same ? saved!.access : ENDED;
  }

  if (fresh) {
    tokens.renew(scope, fresh);
    return fresh.access;
  }
  if (failure instanceof ApiError && REFUSED.includes(failure.status)) {
    tokens.clear(scope);
    return null;
  }
  throw failure;
}

/**
 * Gets a new access token with the refresh token. `used` = the tokens of the call that got the 401.
 * Returns null (and forgets the tokens) when that is refused, "" when that login is no longer the saved one,
 * and throws when the renewal could not be done (the login is kept).
 */
export function renewTokens(scope: AuthScope, used: Tokens | null = tokens.get(scope)): Promise<string | null> {
  const running = renewing.get(scope);
  if (running) return running;

  const job = withLock(`gcx-refresh-${scope}`, () => renew(scope, used)).finally(() => renewing.delete(scope));

  renewing.set(scope, job);
  return job;
}

const bearer = (token?: string): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

export async function gocabxiClient<T = unknown>(path: string, req: ApiRequest = {}): Promise<T> {
  const scope = req.scope ?? "customer";

  // Public call: no token, and a 401 is just an answer (e.g. a wrong OTP), never a redirect.
  if (scope === "none") return send<T>(BASE, path, req);

  const used = tokens.get(scope);
  try {
    return await send<T>(BASE, path, req, bearer(used?.access));
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;

    // The access token has expired (or there was none): renew once and repeat the call.
    const fresh = await renewTokens(scope, used);
    if (fresh) return send<T>(BASE, path, req, bearer(fresh));

    if (fresh === null && (req.redirectOn401 ?? true)) goToLogin(scope);
    throw e;
  }
}

/** get / post / put / patch / delete / upload against the GoCabxi API. Same shape as `api` in client.ts. */
export const gocabxi = createApi(gocabxiClient);
