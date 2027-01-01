import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import type { QueryParams } from "@/shared/types/api.types";
import { adminDelete, adminGet, adminLogin, adminPatch, adminPost, adminPut, healthGet } from "./admin.service";

export type AdminSaveInput = { method: "POST" | "PATCH" | "PUT" | "DELETE"; path: string; body: unknown };

export const adminQueries = {
  /** Any admin list or record, by its proxy path (e.g. "admin/cities") and optional filters. */
  resource: (path: string, query?: QueryParams) =>
    queryOptions({
      queryKey: queryKeys.admin.resource(path, query),
      queryFn: ({ signal }) => adminGet(path, query, signal),
    }),

  /** One health check. Always asked afresh, and a failure is shown at once (no retry, also when offline). */
  health: (path: string) =>
    queryOptions({
      queryKey: queryKeys.admin.resource(path),
      queryFn: ({ signal }) => healthGet(path, signal),
      staleTime: 0,
      retry: false,
      networkMode: "always",
    }),
};

export const adminMutations = {
  /** Create (POST), edit (PATCH), replace (PUT) or remove (DELETE) a record, then refresh every admin list. */
  save: () =>
    mutationOptions({
      mutationFn: ({ method, path, body }: AdminSaveInput) => {
        const send = { POST: adminPost, PATCH: adminPatch, PUT: adminPut, DELETE: adminDelete }[method];
        return send(path, body);
      },
      meta: { invalidates: [queryKeys.admin.all] },
    }),

  /** A calculation or action that does not change any list (e.g. fare preview). */
  action: () => mutationOptions({ mutationFn: ({ path, body }: { path: string; body: unknown }) => adminPost(path, body) }),

  login: () =>
    mutationOptions({
      mutationFn: ({ identifier, password }: { identifier: string; password: string }) => adminLogin(identifier.trim(), password),
    }),
};
