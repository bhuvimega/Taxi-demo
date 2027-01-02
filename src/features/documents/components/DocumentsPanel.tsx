"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/common/Button";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import type { useOwnerDocuments } from "../hooks/use-documents";
import type { OwnerDocument } from "../types/document.types";

type Props = {
  list: ReturnType<typeof useOwnerDocuments>;
  /** Next to the heading. */
  action?: ReactNode;
  /** Notices above the list. */
  children?: ReactNode;
  card: (document: OwnerDocument) => ReactNode;
};

/** The "Documents" section on a company, driver or vehicle page. */
export function DocumentsPanel({ list, action, children, card }: Props) {
  return (
    <section className="panel min-w-0 p-4 sm:p-6" aria-label="Documents">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-semibold">Documents</h2>
        {action}
      </div>
      {children}
      {list.loading ? (
        <AdminLoading rows={2} />
      ) : list.error ? (
        <AdminError message={list.error} onRetry={list.reload} />
      ) : (
        <>
          {list.documents.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">No documents yet</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">{list.documents.map(card)}</ul>
          )}
          <div className="mt-3 space-y-3">
            {list.olderError && <AdminError message={list.olderError} onRetry={list.reloadOlder} />}
            {list.noOlder && <p className="text-sm text-muted-foreground">There are no older documents.</p>}
            {!list.older && (
              <Button size="none" className="h-11 w-full rounded-xl bg-muted px-5 text-foreground hover:bg-muted/70 sm:w-auto" onClick={list.showOlder}>
                Show older documents
              </Button>
            )}
            {list.olderLoading && <AdminLoading rows={1} />}
          </div>
        </>
      )}
    </section>
  );
}
