"use client";

import { useState, type ReactNode } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { EntityForm } from "@/features/admin/components/EntityForm";
import type { FieldSpec } from "@/features/admin/schemas/form";
import type { Row } from "@/features/admin/utils/rows";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { errorMessage, isApiError, type ApiError } from "@/shared/api/api-error";

type Props = {
  title: string;
  /** null = nothing to fill in: the confirmation shows at once. */
  spec: FieldSpec[] | null;
  /** The saved values the form starts with. */
  row?: Row | null;
  path: string;
  method?: "POST" | "PATCH" | "PUT" | "DELETE";
  toBody?: (values: Row) => Row;
  /** What will happen, shown on the confirmation. */
  summary: (body: Row) => ReactNode;
  confirmLabel: string;
  /** No confirmation: the filled form is sent at once. */
  direct?: boolean;
  onClose: () => void;
  onDone: (data: unknown) => void;
  /** The API refused: the record may have changed. */
  onRefused: () => void;
  /** No answer or a server error: the change may have been made. */
  onUnsure: () => void;
};

/** No answer or a server error: nobody can tell whether the change was made. */
export const isUnsure = (e: ApiError) => e.status === 0 || e.status === 408 || e.status >= 500;

/** One settlement (or coupon) change: its fields (if any), then a confirmation, because it is about money. */
export function SettlementAction({ title, spec, row, path, method = "POST", toBody, summary, confirmLabel, direct = false, onClose, onDone, onRefused, onUnsure }: Props) {
  const save = useAdminSave();
  const [body, setBody] = useState<Row | null>(spec ? null : {}); // filled in and waiting to be confirmed
  const unsure = isApiError(save.error) && isUnsure(save.error);
  const refused = save.isError && !unsure;
  const close = () => {
    if (!save.isPending) onClose();
  };

  const send = (filled: Row | null) =>
    save.mutate(
      { method, path, body: spec ? filled : undefined },
      { onSuccess: onDone, onError: (e) => (isUnsure(e) ? onUnsure() : onRefused()) },
    );

  return (
    <AdminModal title={title} onClose={close}>
      {/* The form stays filled in behind the confirmation, so "Back" returns to it. */}
      {spec && (
        <div className={body ? "hidden" : ""}>
          <EntityForm
            spec={spec}
            row={row}
            submitLabel={direct ? confirmLabel : "Review"}
            onSubmit={async (values) => {
              const filled = toBody ? toBody(values) : values;
              setBody(filled);
              if (direct) send(filled);
            }}
            onCancel={close}
          />
        </div>
      )}
      {body && (
        <div className="space-y-3 text-sm">
          <div className="space-y-2 break-words [overflow-wrap:anywhere]">{summary(body)}</div>
          <FormError>{save.isError ? errorMessage(save.error) : ""}</FormError>
          {unsure && <FormError>The change may have been made. Refresh and check the status before doing anything else.</FormError>}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
            {!unsure && !refused && (
              <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={save.isPending} onClick={() => send(body)}>
                {save.isPending ? "Saving..." : confirmLabel}
              </Button>
            )}
            <Button
              size="none"
              className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto"
              disabled={save.isPending}
              onClick={spec && !save.isError ? () => setBody(null) : close}
            >
              {save.isError ? "Close" : spec ? "Back" : "Cancel"}
            </Button>
          </div>
        </div>
      )}
    </AdminModal>
  );
}
