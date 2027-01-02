"use client";

/* eslint-disable @next/next/no-img-element -- a local preview of the picked file. */
import { useEffect, useRef, useState } from "react";
import { useMutation, type QueryKey } from "@tanstack/react-query";
import { Button, buttonClass } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { FocusKeep } from "@/features/documents/components/FocusKeep";
import { fileProblem, IMAGE_TYPES } from "@/features/documents/schemas/upload.schema";
import { fileSize } from "@/features/documents/utils/documents";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { isApiError } from "@/shared/api/api-error";
import type { AuthScope } from "@/shared/auth/token-store";
import { photoMutations } from "../api/photos.queries";
import { photoError } from "../utils/photo";

type Props = {
  title: string;
  path: string;
  scope: AuthScope;
  invalidates: readonly QueryKey[];
  onClose: () => void;
  onDone: () => void;
  /** No answer or a server error: the photo may have been saved. */
  onUnsure: () => void;
};

/** Choose a picture, look at it, then "Save photo". */
export function PhotoDialog({ title, path, scope, invalidates, onClose, onDone, onUnsure }: Props) {
  const save = useMutation(photoMutations.save(path, scope, invalidates));
  const [picked, setPicked] = useState<{ file: File; preview: string } | null>(null);
  const [problem, setProblem] = useState("");
  const sending = useRef(false); // a second press must not send a second copy
  const busy = save.isPending;

  // The local preview is freed when the picture changes or the dialog closes.
  useEffect(() => {
    if (!picked) return;
    return () => URL.revokeObjectURL(picked.preview);
  }, [picked]);

  const choose = (file: File) => {
    const wrong = fileProblem(file, true);
    save.reset();
    setProblem(wrong);
    setPicked(wrong ? null : { file, preview: URL.createObjectURL(file) });
  };

  const send = async () => {
    if (!picked || sending.current) return;
    sending.current = true;
    try {
      await save.mutateAsync(picked.file);
      onDone();
    } catch (e) {
      // 503: file storage is off, so nothing was saved.
      if (isApiError(e) && e.status !== 503 && isUnsure(e)) onUnsure();
    } finally {
      sending.current = false;
    }
  };

  return (
    <AdminModal title={title} onClose={() => !busy && onClose()}>
      <FocusKeep>
        <div className="space-y-4 text-sm">
          <label className={buttonClass({ size: "none", className: `relative h-11 w-full cursor-pointer rounded-xl px-5 text-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 sm:w-auto ${busy ? "pointer-events-none opacity-60" : ""}` })}>
            {picked ? "Change picture" : "Choose picture"}
            {/* No "capture", so a phone offers both the camera and the files. */}
            <input
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              aria-label="Picture"
              aria-invalid={problem ? true : undefined}
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) choose(file);
              }}
            />
          </label>
          {picked ? (
            <div className="space-y-2">
              <img src={picked.preview} alt="Preview of the chosen picture" className="max-h-[45dvh] w-full rounded-xl bg-muted object-contain" />
              <p className="text-muted-foreground [overflow-wrap:anywhere]">
                {picked.file.name} ({fileSize(picked.file.size)})
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">JPEG, PNG or WebP, up to 5 MB.</p>
          )}
          <FormError>{problem || (save.isError ? photoError(save.error) : "")}</FormError>
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={!picked || busy} onClick={() => void send()}>
              {busy ? "Saving..." : "Save photo"}
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </FocusKeep>
    </AdminModal>
  );
}
