"use client";

import { useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { FocusKeep } from "@/features/documents/components/FocusKeep";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import type { AuthScope } from "@/shared/auth/token-store";
import { photoMutations } from "../api/photos.queries";
import { PhotoDialog } from "./PhotoDialog";

const UNSURE = "We could not confirm the photo. Check it before trying again.";

type Props = {
  path: string;
  scope: AuthScope;
  /** The cached records that show this photo. */
  invalidates: readonly QueryKey[];
  hasPhoto: boolean;
  /** "Remove photo" with this warning (the driver's own photo only). */
  removeWarning?: string;
};

/** "Add photo" or "Change photo" (and for the driver "Remove photo"), with their dialogs and messages. */
export function PhotoActions({ path, scope, invalidates, hasPhoto, removeWarning }: Props) {
  const client = useQueryClient();
  const remove = useMutation(photoMutations.removeMine(invalidates));
  const [open, setOpen] = useState<"save" | "remove" | null>(null);
  const [done, setDone] = useState("");
  const [problem, setProblem] = useState("");

  const reload = () => Promise.all(invalidates.map((queryKey) => client.invalidateQueries({ queryKey })));
  const show = (next: "save" | "remove") => {
    setDone("");
    setProblem("");
    remove.reset();
    setOpen(next);
  };
  const unsure = () => {
    setOpen(null);
    setProblem(UNSURE);
    void reload();
  };

  const confirmRemove = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        setOpen(null);
        setDone("Photo removed.");
      },
      onError: (e) => {
        if (isApiError(e) && e.status !== 503 && isUnsure(e)) unsure();
        else if (isApiError(e) && e.status === 404) void reload();
      },
    });

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="none" className="h-11 rounded-xl px-5" onClick={() => show("save")}>
          {hasPhoto ? "Change photo" : "Add photo"}
        </Button>
        {removeWarning && hasPhoto && (
          <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-5 text-background hover:bg-destructive/90" onClick={() => show("remove")}>
            Remove photo
          </Button>
        )}
      </div>
      <FormError>{problem}</FormError>
      {done && (
        <p role="status" className="text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}

      {open === "save" && (
        <PhotoDialog
          title={hasPhoto ? "Change photo" : "Add photo"}
          path={path}
          scope={scope}
          invalidates={invalidates}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null);
            setDone("Photo saved.");
          }}
          onUnsure={unsure}
        />
      )}

      {open === "remove" && (
        <AdminModal title="Remove photo" onClose={() => !remove.isPending && setOpen(null)}>
          <FocusKeep>
            <p className="text-sm text-muted-foreground">{removeWarning}</p>
            <FormError className="mt-2">{remove.isError ? errorMessage(remove.error) : ""}</FormError>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <Button variant="light" size="none" className="h-11 w-full rounded-xl bg-destructive px-6 text-background hover:bg-destructive/90 sm:w-auto" disabled={remove.isPending} onClick={confirmRemove}>
                {remove.isPending ? "Removing..." : "Remove"}
              </Button>
              <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={remove.isPending} onClick={() => setOpen(null)}>
                Cancel
              </Button>
            </div>
          </FocusKeep>
        </AdminModal>
      )}
    </div>
  );
}
