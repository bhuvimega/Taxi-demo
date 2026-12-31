// shared/auth/token-store.ts: the GoCabxi API login tokens, kept in the browser.
//
// The browser calls https://api.gocabxi.com directly, so it holds the tokens itself:
//   - one pair per scope, so a customer login and an admin login never mix
//   - saved in localStorage (key in config/storage.ts), so a reload keeps you signed in
//
// localStorage can be read by any script on the page, so never add third-party scripts you do not trust.
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { STORAGE_KEYS } from "@/config/storage";
import { getQueryClient } from "@/shared/api/query-client";
import { queryKeys } from "@/shared/api/query-keys";
import type { Tokens } from "./tokens";

export type AuthScope = "customer" | "admin" | "driver";

type TokenState = {
  customer: Tokens | null;
  admin: Tokens | null;
  driver: Tokens | null;
  setTokens: (scope: AuthScope, tokens: Tokens) => void;
  clearTokens: (scope: AuthScope) => void;
};

export const useTokenStore = create<TokenState>()(
  persist(
    (set) => ({
      customer: null,
      admin: null,
      driver: null,
      setTokens: (scope, tokens) => set({ [scope]: tokens }),
      clearTokens: (scope) => set({ [scope]: null }),
    }),
    {
      name: STORAGE_KEYS.tokens,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ customer: s.customer, admin: s.admin, driver: s.driver }),
    },
  ),
);

/** For code outside React (the HTTP client, logout). */
export const tokens = {
  get: (scope: AuthScope) => useTokenStore.getState()[scope],
  /** A new sign-in. */
  set: (scope: AuthScope, value: Tokens) =>
    useTokenStore.getState().setTokens(scope, { ...value, login: `${Date.now()}-${Math.random()}` }),
  /** New tokens for the same sign-in. */
  renew: (scope: AuthScope, value: Tokens) =>
    useTokenStore.getState().setTokens(scope, { ...value, login: useTokenStore.getState()[scope]?.login }),
  clear: (scope: AuthScope) => useTokenStore.getState().clearTokens(scope),
};

/** The cached data that belongs to each login. */
const CACHE_KEYS = {
  customer: [queryKeys.auth.all, queryKeys.bookings.all, queryKeys.vendor.all],
  admin: [queryKeys.admin.all],
  driver: [queryKeys.driver.all],
} as const;

/**
 * Reads what other tabs have saved. A login that was changed or removed there loses its cached data here,
 * so one account's data is never shown to another.
 */
export async function syncTokens() {
  const before = useTokenStore.getState();
  await useTokenStore.persist.rehydrate();
  const after = useTokenStore.getState();

  for (const scope of ["customer", "admin", "driver"] as const) {
    const was = before[scope];
    const now = after[scope];
    if (Boolean(was) === Boolean(now) && was?.login === now?.login) continue;
    const client = getQueryClient();
    for (const queryKey of CACHE_KEYS[scope]) {
      // Signed in as someone else: load again. Signed out: only empty it, as there is nothing to load with.
      if (now) void client.resetQueries({ queryKey });
      else client.getQueryCache().findAll({ queryKey }).forEach((query) => query.reset());
    }
  }
}

// The browser tells a tab about the OTHER tabs' changes only. Without this, a tab keeps using (and saves back) old tokens.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEYS.tokens || e.key === null) void syncTokens();
  });
}

const subscribeHydration = (onChange: () => void) => useTokenStore.persist.onFinishHydration(onChange);
const isHydrated = () => useTokenStore.persist.hasHydrated();

/**
 * "checking" until the saved tokens have been read (and always on the server), then "in" or "out".
 * Pages that need a login wait for "checking" to end before deciding to redirect.
 */
export function useAuthStatus(scope: AuthScope): "checking" | "in" | "out" {
  const hydrated = useSyncExternalStore(subscribeHydration, isHydrated, () => false);
  const signedIn = useTokenStore((s) => Boolean(s[scope]));
  if (!hydrated) return "checking";
  return signedIn ? "in" : "out";
}
