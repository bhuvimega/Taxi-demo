"use client";

/* eslint-disable @next/next/no-img-element -- next/image would put the private file link into an address of ours. */
import { useState } from "react";
import { Button, buttonClass } from "@/components/common/Button";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import type { useFileLink } from "../hooks/use-documents";
import { FocusKeep } from "./FocusKeep";

/** The opened file: a preview for a picture, and a link that opens any file in a new tab. */
export function FileViewer({ file }: { file: ReturnType<typeof useFileLink> }) {
  const [broken, setBroken] = useState("");
  const { target, link, error, expired } = file;
  if (!target) return null;
  const type = link?.contentType || target.document.files.find((f) => f.side === target.side)?.contentType || "";
  const title = `${target.document.typeLabel} (${target.side})`;
  const again = () => file.open(target);

  return (
    <AdminModal title={title} onClose={file.close}>
      <FocusKeep>
        {error ? (
          <AdminError message={error} onRetry={again} />
        ) : expired ? (
          <div className="space-y-3">
            <p role="status" className="text-sm font-semibold">
              This link has expired
            </p>
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={again}>
              Get a new link
            </Button>
          </div>
        ) : !link ? (
          <AdminLoading rows={2} />
        ) : (
          <div className="space-y-3">
            {type.startsWith("image/") &&
              (broken === link.url ? (
                <p className="text-sm text-muted-foreground">The preview could not be shown. Use “Open file”.</p>
              ) : (
                <img src={link.url} alt={title} referrerPolicy="no-referrer" className="max-h-[60dvh] w-full rounded-xl bg-muted object-contain" onError={() => setBroken(link.url)} />
              ))}
            <a href={link.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className={buttonClass({ size: "none", className: "h-11 w-full rounded-xl px-6 sm:w-auto" })}>
              Open file
            </a>
          </div>
        )}
      </FocusKeep>
    </AdminModal>
  );
}
