// BROWSER service for documents. The vendor calls with the mobile OTP login (the default scope), the admin with the admin's.
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";
import type { AuthScope } from "@/shared/auth/token-store";
import type { FileSide } from "../types/document.types";
import type { UploadValues } from "../schemas/upload.schema";

export const getDocumentTypes = (scope: AuthScope, signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.documents.types, { scope, signal });

/** `history` also gives the replaced ones. */
export const listDocuments = (base: string, scope: AuthScope, history: boolean, signal?: AbortSignal) =>
  gocabxi.get<unknown>(base, { scope, query: { history: history || undefined }, signal });

/** multipart/form-data: the browser sets the Content-Type. Empty fields are left out. */
export const uploadDocument = (base: string, v: UploadValues) =>
  gocabxi.upload<unknown>(base, {
    type: v.type,
    documentNumber: v.documentNumber || undefined,
    issueDate: v.issueDate || undefined,
    expiryDate: v.expiryDate || undefined,
    file: v.file,
    back: v.back,
  });

/** A short-lived link to one side of a document. It is not cached anywhere. */
export const getDocumentFile = (base: string, id: string, side: FileSide, scope: AuthScope) =>
  gocabxi.get<unknown>(GOCABXI_API.documents.file(base, id, side), { scope });

export const deleteDocument = (base: string, id: string) =>
  gocabxi.delete<unknown>(GOCABXI_API.documents.one(base, id));

export const listDocumentQueue = (status: string, ownerType: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.admin.documents, { scope: "admin", query: { status, ownerType }, signal });

export const verifyDocument = (base: string, id: string) =>
  gocabxi.post<unknown>(GOCABXI_API.documents.action(base, id, "verify"), undefined, { scope: "admin" });

export const rejectDocument = (base: string, id: string, reason: string) =>
  gocabxi.post<unknown>(GOCABXI_API.documents.action(base, id, "reject"), { reason }, { scope: "admin" });
