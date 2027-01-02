"use client";

import { useFileLink, useOwnerDocuments } from "../hooks/use-documents";
import type { OwnerType } from "../types/document.types";
import { adminBase } from "../utils/documents";
import { DocumentCard } from "./DocumentCard";
import { DocumentsPanel } from "./DocumentsPanel";
import { FileViewer } from "./FileViewer";
import { useReview } from "./Review";

/** The documents on an admin company, driver or vehicle page: view, verify and reject. */
export default function AdminDocuments({ ownerType, ownerId }: { ownerType: OwnerType; ownerId: string }) {
  const base = adminBase(ownerType, ownerId);
  const list = useOwnerDocuments(base, "admin");
  const file = useFileLink("admin");
  const review = useReview();

  return (
    <>
      <DocumentsPanel
        list={list}
        card={(d) => (
          <DocumentCard
            key={d.id}
            document={d}
            onView={(side) => file.open({ document: d, side, base })}
            // The page already knows whose document it is.
            actions={review.actions({ ...d, ownerType, [`${ownerType}Id`]: ownerId })}
          />
        )}
      >
        <p className="mb-3 text-sm text-muted-foreground">Verifying a document does not approve the driver, vehicle or vendor.</p>
        {review.notices}
      </DocumentsPanel>
      {review.dialog}
      <FileViewer file={file} />
    </>
  );
}
