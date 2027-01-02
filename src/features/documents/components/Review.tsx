"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { TextArea } from "@/components/form";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { formatDateLong } from "@/shared/utils/format-date";
import { documentMutations } from "../api/documents.queries";
import { useRefreshDocuments } from "../hooks/use-documents";
import { rejectSchema } from "../schemas/upload.schema";
import type { OwnerDocument } from "../types/document.types";
import { adminBase, expiryWarning, ownerIdOf } from "../utils/documents";
import { FocusKeep } from "./FocusKeep";

const UNSURE = "We could not confirm that. Check the document's status before trying again.";

type Acting = { key: "verify" | "reject"; document: OwnerDocument };

/** Verify and reject: the buttons for a card, the notices and the dialog. Used by the queue and the owner pages. */
export function useReview() {
  const review = useMutation(documentMutations.review());
  const refresh = useRefreshDocuments("admin");
  const [acting, setActing] = useState<Acting | null>(null);
  const [done, setDone] = useState("");
  const [problem, setProblem] = useState("");
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until the list is read again
  const sending = useRef(false);

  const ask = (key: Acting["key"], document: OwnerDocument) => {
    review.reset();
    setDone("");
    setProblem("");
    setActing({ key, document });
  };

  const send = async ({ key, document }: Acting, reason?: string) => {
    if (sending.current || document.ownerType === "") return;
    sending.current = true;
    try {
      await review.mutateAsync({ base: adminBase(document.ownerType, ownerIdOf(document)), id: document.id, reason });
      setActing(null);
      setDone(key === "verify" ? "Document verified." : "Document rejected.");
    } catch (e) {
      if (isApiError(e) && isUnsure(e)) {
        setActing(null);
        setHeld(true);
        refresh().then(
          () => {
            setHeld(false);
            setProblem(UNSURE);
          },
          () => null, // the notice with "Refresh list" stays
        );
      } else if (isApiError(e) && (e.status === 409 || e.status === 404)) {
        setActing(null);
        setProblem(e.status === 409 ? "This document was already checked." : errorMessage(e));
        void refresh().catch(() => null);
      }
    } finally {
      sending.current = false;
    }
  };

  return {
    actions: (d: OwnerDocument) =>
      !held &&
      d.status === "pending" &&
      ownerIdOf(d) && (
        <>
          <Button size="none" className="h-11 rounded-xl px-4 text-sm" onClick={() => ask("verify", d)}>
            Verify
          </Button>
          <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-4 text-sm text-background hover:bg-destructive/90" onClick={() => ask("reject", d)}>
            Reject
          </Button>
        </>
      ),
    notices: (
      <div className="space-y-3 pb-3 empty:hidden">
        {held && <RefreshNotice message={UNSURE} label="Refresh list" refresh={refresh} onRefreshed={() => setHeld(false)} />}
        <FormError>{problem}</FormError>
        {done && (
          <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
            {done}
          </p>
        )}
      </div>
    ),
    dialog: acting && (
      <ReviewDialog
        acting={acting}
        busy={review.isPending}
        error={review.isError ? errorMessage(review.error) : ""}
        onSend={(reason) => void send(acting, reason)}
        onClose={() => !review.isPending && setActing(null)}
      />
    ),
  };
}

type DialogProps = { acting: Acting; busy: boolean; error: string; onSend: (reason?: string) => void; onClose: () => void };

function ReviewDialog({ acting, busy, error, onSend, onClose }: DialogProps) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(rejectSchema), defaultValues: { reason: "" } });
  const { key, document: d } = acting;
  const verify = key === "verify";

  return (
    <AdminModal title={verify ? "Verify document" : "Reject document"} onClose={onClose}>
      <FocusKeep>
        <form onSubmit={verify ? (e) => (e.preventDefault(), onSend()) : handleSubmit((v) => onSend(v.reason))} noValidate className="space-y-3 text-sm [overflow-wrap:anywhere]">
          <p className="font-semibold">{d.typeLabel}</p>
          <p>Number: {d.documentNumber || "-"}</p>
          <p>Expiry date: {d.expiryDate ? formatDateLong(d.expiryDate) : "-"}</p>
          {verify ? (
            <>
              {expiryWarning(d) === "Expired" && (
                <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 font-semibold text-destructive">
                  Warning: this document has expired.
                </p>
              )}
              <p className="text-muted-foreground">This cannot be undone here.</p>
            </>
          ) : (
            <TextArea control={control} name="reason" label="Reason" required maxLength={500} showCount readOnly={busy} hint="The vendor will see this reason." />
          )}
          <FormError>{error}</FormError>
          <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
            <Button type="submit" variant={verify ? "solid" : "light"} size="none" className={`h-11 w-full rounded-xl px-6 sm:w-auto ${verify ? "" : "bg-destructive text-background hover:bg-destructive/90"}`} disabled={busy}>
              {busy ? "Saving..." : verify ? "Confirm verify" : "Confirm reject"}
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </FocusKeep>
    </AdminModal>
  );
}
