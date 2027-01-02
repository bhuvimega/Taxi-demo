// Every document query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import type { AuthScope } from "@/shared/auth/token-store";
import type { UploadValues } from "../schemas/upload.schema";
import { readDocuments, readDocumentTypes } from "../utils/documents";
import { deleteDocument, getDocumentTypes, listDocumentQueue, listDocuments, rejectDocument, uploadDocument, verifyDocument } from "./documents.service";

const listKey = (base: string, scope: AuthScope, history: boolean) =>
  scope === "admin" ? queryKeys.admin.documentList(base, history) : queryKeys.vendor.documentList(base, history);

export const documentQueries = {
  types: (scope: AuthScope) =>
    queryOptions({
      queryKey: queryKeys.documentTypes.all,
      queryFn: async ({ signal }) => readDocumentTypes(await getDocumentTypes(scope, signal)),
    }),

  list: (base: string, scope: AuthScope, history: boolean) =>
    queryOptions({
      queryKey: listKey(base, scope, history),
      queryFn: async ({ signal }) => readDocuments(await listDocuments(base, scope, history, signal)),
      staleTime: 0,
    }),

  queue: (status: string, ownerType: string) =>
    queryOptions({
      queryKey: queryKeys.admin.documentQueue(status, ownerType),
      queryFn: async ({ signal }) => readDocuments(await listDocumentQueue(status, ownerType, signal)),
      staleTime: 0,
    }),
};

export const documentMutations = {
  upload: (base: string) =>
    mutationOptions({
      mutationFn: (values: UploadValues) => uploadDocument(base, values),
      meta: { invalidates: [queryKeys.vendor.documents()] },
    }),

  remove: (base: string) =>
    mutationOptions({
      mutationFn: (id: string) => deleteDocument(base, id),
      meta: { invalidates: [queryKeys.vendor.documents()] },
    }),

  /** Verify or reject, then load the queue and the owner's documents again. */
  review: () =>
    mutationOptions({
      mutationFn: ({ base, id, reason }: { base: string; id: string; reason?: string }) =>
        reason === undefined ? verifyDocument(base, id) : rejectDocument(base, id, reason),
      meta: { invalidates: [queryKeys.admin.documents()] },
    }),
};
