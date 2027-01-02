"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authQueries } from "@/features/auth/api/auth.queries";
import { errorMessage } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuthStatus, type AuthScope } from "@/shared/auth/token-store";
import { documentQueries } from "../api/documents.queries";
import { getDocumentFile } from "../api/documents.service";
import type { FileLink, FileSide, OwnerDocument, OwnerType } from "../types/document.types";
import { readFileLink, vendorAdminRole } from "../utils/documents";

/** One owner's documents. The replaced ones are asked for only after "Show older documents". */
export function useOwnerDocuments(base: string, scope: AuthScope) {
  const enabled = useAuthStatus(scope) === "in";
  const [older, setOlder] = useState(false);
  const current = useQuery({ ...documentQueries.list(base, scope, false), enabled });
  const history = useQuery({ ...documentQueries.list(base, scope, true), enabled: enabled && older });
  const documents = (older && history.data) || current.data || [];

  return {
    documents,
    loading: current.isPending,
    error: current.isError ? errorMessage(current.error) : "",
    reload: () => void current.refetch(),
    older,
    showOlder: () => setOlder(true),
    olderLoading: older && history.isFetching && !history.data,
    olderError: older && history.isError ? errorMessage(history.error) : "",
    reloadOlder: () => void history.refetch(),
    noOlder: older && Boolean(history.data) && !history.data?.some((d) => d.status === "replaced"),
  };
}

/**
 * What the signed-in person may do with these documents. The company's own are uploaded only once "/auth/me"
 * confirms the Vendor Admin role; drivers' and vehicles' documents are not limited.
 */
export function useDocumentRights(ownerType: OwnerType) {
  const signedIn = useAuthStatus("customer") === "in";
  const company = ownerType === "vendor";
  const me = useQuery({ ...authQueries.me(), enabled: company && signedIn });
  const role = company ? vendorAdminRole(me.data) : "admin";

  return {
    canUpload: role === "admin",
    /** Known to be someone else: nothing can be changed. */
    readOnly: role === "other",
    /** The answer has arrived (or failed) and does not say. */
    unchecked: role === "unknown" && !me.isPending && !me.isFetching,
    retry: () => void me.refetch(),
  };
}

/** Reads the lists again. Rejects when that could not be done. */
export function useRefreshDocuments(scope: AuthScope) {
  const client = useQueryClient();
  const queryKey = scope === "admin" ? queryKeys.admin.documents() : queryKeys.vendor.documents();
  return () => client.invalidateQueries({ queryKey }, { throwOnError: true });
}

export function useDocumentTypes(scope: AuthScope) {
  return useQuery({ ...documentQueries.types(scope), enabled: useAuthStatus(scope) === "in" });
}

export function useDocumentQueue(status: string, ownerType: string) {
  const q = useQuery({ ...documentQueries.queue(status, ownerType), enabled: useAuthStatus("admin") === "in" });
  return {
    documents: q.data ?? [],
    loading: q.isPending,
    error: q.isError ? errorMessage(q.error) : "",
    reload: () => void q.refetch(),
  };
}

export type FileTarget = { document: OwnerDocument; side: FileSide; base: string };

/**
 * The link to one file. It is asked for only when a View button is pressed, kept in this component's memory only
 * (never in the query cache, storage or our own address) and dropped when the dialog closes.
 */
export function useFileLink(scope: AuthScope) {
  const [target, setTarget] = useState<FileTarget | null>(null);
  const [link, setLink] = useState<FileLink | null>(null);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const asked = useRef(0); // an answer for a closed or older request is ignored

  const open = (next: FileTarget) => {
    const mine = ++asked.current;
    setTarget(next);
    setLink(null);
    setError("");
    setExpired(false);
    getDocumentFile(next.base, next.document.id, next.side, scope)
      .then((data) => {
        if (mine === asked.current) setLink(readFileLink(data));
      })
      .catch((e: unknown) => {
        if (mine === asked.current) setError(errorMessage(e));
      });
  };

  useEffect(() => {
    if (!link) return;
    const end = () => {
      if (Date.now() < link.expiresAt) return;
      setExpired(true);
      setLink(null);
    };
    const timer = setTimeout(end, Math.max(0, link.expiresAt - Date.now()));
    // A timer can run late while the tab is hidden or the phone sleeps.
    document.addEventListener("visibilitychange", end);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", end);
    };
  }, [link]);

  return {
    target,
    link,
    error,
    expired,
    open,
    close: () => {
      asked.current++;
      setTarget(null);
      setLink(null);
      setError("");
      setExpired(false);
    },
  };
}
