"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError } from "@/features/admin/components/AdminState";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { documentMutations } from "../api/documents.queries";
import { useDocumentRights, useFileLink, useOwnerDocuments, useRefreshDocuments } from "../hooks/use-documents";
import type { OwnerDocument, OwnerType } from "../types/document.types";
import { canUploadAgain, vendorBase } from "../utils/documents";
import { DocumentCard } from "./DocumentCard";
import { DocumentsPanel } from "./DocumentsPanel";
import { FileViewer } from "./FileViewer";
import { FocusKeep } from "./FocusKeep";
import { UploadForm } from "./UploadForm";

const DELETABLE = ["pending", "rejected"];

/** The vendor's documents for the company, one driver or one vehicle: view, upload, upload again and delete. */
export default function VendorDocuments({ ownerType, ownerId }: { ownerType: OwnerType; ownerId?: string }) {
  const base = vendorBase(ownerType, ownerId);
  const list = useOwnerDocuments(base, "customer");
  const refresh = useRefreshDocuments("customer");
  const file = useFileLink("customer");
  const { canUpload, readOnly, unchecked, retry } = useDocumentRights(ownerType);
  const remove = useMutation(documentMutations.remove(base));
  const [uploading, setUploading] = useState<{ type: string } | null>(null);
  const [deleting, setDeleting] = useState<OwnerDocument | null>(null);
  const [done, setDone] = useState("");
  const [problem, setProblem] = useState("");
  const [held, setHeld] = useState(""); // a change may have gone through: nothing more until the list is read again

  const clear = () => {
    setDone("");
    setProblem("");
  };
  const upload = (type: string) => {
    clear();
    setUploading({ type });
  };
  const askDelete = (d: OwnerDocument) => {
    clear();
    remove.reset();
    setDeleting(d);
  };
  const unsure = (message: string) => {
    setHeld(message);
    refresh().then(
      () => {
        setHeld("");
        setProblem(message);
      },
      () => null, // the notice with "Refresh list" stays
    );
  };

  const confirmDelete = (d: OwnerDocument) =>
    remove.mutate(d.id, {
      onSuccess: () => {
        setDeleting(null);
        setDone("Document deleted.");
      },
      onError: (e) => {
        if (isApiError(e) && isUnsure(e)) {
          setDeleting(null);
          unsure("We could not confirm the delete. Check the list before trying again.");
        } else if (isApiError(e) && (e.status === 409 || e.status === 404)) {
          setDeleting(null);
          setProblem(errorMessage(e));
          void refresh().catch(() => null);
        }
      },
    });

  return (
    <>
      <DocumentsPanel
        list={list}
        action={
          !held &&
          canUpload && (
            <Button size="none" className="h-11 rounded-xl px-5" disabled={list.loading} onClick={() => upload("")}>
              Upload document
            </Button>
          )
        }
        card={(d) => (
          <DocumentCard
            key={d.id}
            document={d}
            onView={(side) => file.open({ document: d, side, base })}
            actions={
              !held &&
              !readOnly && (
                <>
                  {canUpload && canUploadAgain(d, list.documents) && (
                    <Button size="none" className="h-11 rounded-xl px-4 text-sm" onClick={() => upload(d.type)}>
                      Upload again
                    </Button>
                  )}
                  {DELETABLE.includes(d.status) && (
                    <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-4 text-sm text-background hover:bg-destructive/90" onClick={() => askDelete(d)}>
                      Delete
                    </Button>
                  )}
                </>
              )
            }
          />
        )}
      >
        <div className="space-y-3 pb-3 empty:hidden">
          {held && <RefreshNotice message={held} label="Refresh list" refresh={refresh} onRefreshed={() => setHeld("")} />}
          {readOnly && <p className="text-sm text-muted-foreground">Only the Vendor Admin can change these documents.</p>}
          {unchecked && <AdminError message="We could not check your role, so upload is hidden." onRetry={retry} />}
          <FormError>{problem}</FormError>
          {done && (
            <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
              {done}
            </p>
          )}
        </div>
      </DocumentsPanel>

      {uploading && (
        <UploadForm
          base={base}
          ownerType={ownerType}
          type={uploading.type}
          onClose={() => setUploading(null)}
          onDone={() => {
            setUploading(null);
            setDone("Document uploaded. It is waiting for check.");
          }}
          onUnsure={() => {
            setUploading(null);
            unsure("We could not confirm the upload. Check the list before trying again.");
          }}
          onChanged={() => void refresh().catch(() => null)}
        />
      )}

      {deleting && (
        <AdminModal title="Delete document" onClose={() => !remove.isPending && setDeleting(null)}>
          <FocusKeep>
            <p className="break-words text-sm text-muted-foreground">
              Delete {deleting.typeLabel}
              {deleting.documentNumber ? ` (${deleting.documentNumber})` : ""}?
            </p>
            <FormError className="mt-2">{remove.isError ? errorMessage(remove.error) : ""}</FormError>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <Button variant="light" size="none" className="h-11 w-full rounded-xl bg-destructive px-6 text-background hover:bg-destructive/90 sm:w-auto" disabled={remove.isPending} onClick={() => confirmDelete(deleting)}>
                {remove.isPending ? "Deleting..." : "Delete"}
              </Button>
              <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={remove.isPending} onClick={() => setDeleting(null)}>
                Cancel
              </Button>
            </div>
          </FocusKeep>
        </AdminModal>
      )}

      <FileViewer file={file} />
    </>
  );
}
