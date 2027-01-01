"use client";

import { AdminModal } from "@/features/admin/components/AdminModal";
import type { Row } from "@/features/admin/utils/rows";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";
import { get } from "@/shared/utils/pick";

/** Messages for the `code` the API puts in an error body. Any other refusal shows the API's own message. */
const CODE_MESSAGES: Record<string, string> = {
  PAYMENTS_UNAVAILABLE: "The payment provider is unavailable right now.",
};

type Props = {
  refund: Row; // the table row: id, reference, amount
  onClose: () => void;
  onDone: () => void;
  /** The API refused: the refund may have changed. */
  onRefused: () => void;
  /** No answer or a server error: the retry may have gone through. */
  onUnsure: () => void;
};

/** "Retry refund" for one failed refund, confirmed first because it moves money. */
export function RetryRefund({ refund, onClose, onDone, onRefused, onUnsure }: Props) {
  const save = useAdminSave();
  const error = save.error;
  const unsure = isApiError(error) && (error.status === 0 || error.status === 408 || error.status >= 500);
  const refused = save.isError && !unsure;
  const code = isApiError(error) ? String(get(error.data, "code") ?? "") : "";
  const close = () => {
    if (!save.isPending) onClose();
  };

  const confirm = () =>
    save.mutate(
      { method: "POST", path: GOCABXI_API.admin.retryRefund(String(refund.id)), body: undefined },
      {
        onSuccess: onDone,
        onError: (e) => (e.status === 0 || e.status === 408 || e.status >= 500 ? onUnsure() : onRefused()),
      },
    );

  return (
    <AdminModal title="Retry refund" onClose={close}>
      <div className="space-y-3 text-sm">
        <p className="font-semibold">This moves money. Please check before you confirm.</p>
        <p>
          Retry the refund of <strong>{String(refund.amount)}</strong> for booking <strong className="break-all">{String(refund.reference ?? "-")}</strong>?
        </p>
        <FormError>{save.isError ? (CODE_MESSAGES[code] ?? errorMessage(error)) : ""}</FormError>
        {unsure && <FormError>The retry may have gone through. Refresh the list and check the status before doing anything else.</FormError>}
        <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
          {!unsure && !refused && (
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={save.isPending} onClick={confirm}>
              {save.isPending ? "Sending..." : "Confirm retry"}
            </Button>
          )}
          <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={save.isPending} onClick={close}>
            {save.isError ? "Close" : "Cancel"}
          </Button>
        </div>
      </div>
    </AdminModal>
  );
}
