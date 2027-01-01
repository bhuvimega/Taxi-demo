"use client";

import { useState } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { creditNoteFields } from "@/features/admin/schemas/specs";
import type { Row } from "@/features/admin/utils/rows";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { ApiError, errorMessage, isApiError } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";
import { rupeesExact } from "@/shared/utils/format-currency";
import { num } from "@/shared/utils/pick";

/** "Raise credit note" on one invoice: the form, then a confirmation, because it moves money. */
export function RaiseCreditNote({ number }: { number: string }) {
  const save = useAdminSave();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState<Row | null>(null); // filled in and waiting to be confirmed
  const [done, setDone] = useState(false);

  const close = () => {
    if (save.isPending) return;
    setOpen(false);
    setBody(null);
  };

  const review = async (payload: Row) => {
    const amounts = [num(payload.fareAmount) ?? 0, num(payload.tollsAmount) ?? 0];
    if (amounts.some((a) => a < 0) || amounts.every((a) => a === 0))
      throw new ApiError(400, "Enter a fare amount or a tolls amount above zero.");
    save.reset();
    setBody(payload);
  };

  const confirm = () =>
    save.mutate(
      { method: "POST", path: GOCABXI_API.admin.invoiceCreditNotes(number), body },
      {
        onSuccess: () => {
          setDone(true);
          setOpen(false);
          setBody(null);
        },
      },
    );

  // No answer or a server error: the credit note may exist, so a second try is not offered blindly.
  const unsure = isApiError(save.error) && (save.error.status === 0 || save.error.status >= 500);

  return (
    <div className="panel p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">Actions</h2>
      <p className="mb-4 text-sm text-muted-foreground">A credit note takes money off this invoice. The API will explain if it is refused.</p>
      <Button
        size="none"
        className="h-11 w-full rounded-xl px-5 sm:w-auto"
        onClick={() => {
          setDone(false);
          save.reset();
          setOpen(true);
        }}
      >
        Raise credit note
      </Button>
      {done && (
        <p role="status" className="mt-3 rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          Credit note raised. It is listed under Credit notes.
        </p>
      )}

      {open && (
        <AdminModal title={`Credit note: ${number}`} onClose={close}>
          {/* The form stays filled in behind the confirmation, so "Back" returns to it. */}
          <div className={body ? "hidden" : ""}>
            <EntityForm spec={creditNoteFields} submitLabel="Review" onSubmit={review} onCancel={close} />
          </div>
          {body && (
            <div className="space-y-3 text-sm">
              <p className="font-semibold">This moves money. Please check before you confirm.</p>
              <ul className="space-y-1">
                <li>Fare credited: <strong>{rupeesExact(num(body.fareAmount) ?? 0)}</strong> before GST</li>
                <li>Tolls and parking credited: <strong>{rupeesExact(num(body.tollsAmount) ?? 0)}</strong></li>
                <li>{body.refund ? "The customer's payment is refunded." : "No refund is made to the customer's payment."}</li>
                <li>{body.recoverFromVendor ? "The vendor payout is lowered." : "The vendor payout is not changed."}</li>
              </ul>
              <FormError>{save.isError ? errorMessage(save.error) : ""}</FormError>
              {unsure && <FormError>The credit note may have been raised. Check Credit notes before trying again.</FormError>}
              <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
                {!unsure && (
                  <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={save.isPending} onClick={confirm}>
                    {save.isPending ? "Saving..." : "Confirm credit note"}
                  </Button>
                )}
                <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={save.isPending} onClick={unsure ? close : () => setBody(null)}>
                  {unsure ? "Close" : "Back"}
                </Button>
              </div>
            </div>
          )}
        </AdminModal>
      )}
    </div>
  );
}
