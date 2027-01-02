"use client";

import { useId, useRef } from "react";
import { useController, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button, buttonClass } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { DatePicker, Select, TextInput } from "@/components/form";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { indiaDay } from "@/shared/utils/format-date";
import { documentMutations } from "../api/documents.queries";
import { useDocumentTypes } from "../hooks/use-documents";
import { EXPIRY_REQUIRED, FILE_TYPES, uploadSchema, type UploadValues } from "../schemas/upload.schema";
import type { OwnerType } from "../types/document.types";
import { fileSize, uploadError } from "../utils/documents";
import { FocusKeep } from "./FocusKeep";

/** A file picker with a filled button. No "capture", so a phone offers both the camera and the files. */
function FileField({ control, name, label, required, disabled }: { control: Control<UploadValues>; name: "file" | "back"; label: string; required?: boolean; disabled: boolean }) {
  const id = useId();
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ control, name });
  const file = field.value;
  const message = fieldState.error?.message;

  return (
    <div className="min-w-0 sm:col-span-2">
      <span className="field-label">
        {label}
        {required && " *"}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <label className={buttonClass({ size: "none", className: `relative h-11 cursor-pointer rounded-xl px-5 text-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ${disabled ? "pointer-events-none opacity-60" : ""}` })}>
          {file ? "Change file" : "Choose file"}
          <input
            ref={ref}
            type="file"
            accept={FILE_TYPES.join(",")}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label={label}
            aria-required={required || undefined}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? `${id}-error` : `${id}-file`}
            disabled={disabled}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              // Cleared, so that the same file can be picked again after "Remove".
              e.target.value = "";
              if (picked) field.onChange(picked);
            }}
          />
        </label>
        {file && (
          <Button size="none" className="h-11 rounded-xl bg-muted px-5 text-sm text-foreground hover:bg-muted/70" aria-label={`Remove ${label.toLowerCase()}`} disabled={disabled} onClick={() => field.onChange(null)}>
            Remove
          </Button>
        )}
      </div>
      <p id={`${id}-file`} className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
        {file ? `${file.name} (${fileSize(file.size)})` : "PDF, JPEG, PNG or WebP, up to 5 MB."}
      </p>
      <FormError id={`${id}-error`}>{message}</FormError>
    </div>
  );
}

type Props = {
  base: string;
  ownerType: OwnerType;
  /** The type already chosen ("Upload again"). */
  type: string;
  onClose: () => void;
  onDone: () => void;
  /** No answer or a server error: the document may have been saved. */
  onUnsure: () => void;
  /** The API says the list has changed. */
  onChanged: () => void;
};

export function UploadForm({ base, ownerType, type, onClose, onDone, onUnsure, onChanged }: Props) {
  const types = useDocumentTypes("customer");
  const upload = useMutation(documentMutations.upload(base));
  const sending = useRef(false); // a second press must not send a second copy
  const { control, handleSubmit } = useForm<UploadValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { type, documentNumber: "", issueDate: "", expiryDate: "", file: null, back: null },
  });
  const picked = useWatch({ control, name: "type" });
  const busy = upload.isPending;

  const send = async (values: UploadValues) => {
    if (sending.current) return;
    sending.current = true;
    try {
      await upload.mutateAsync(values);
      onDone();
    } catch (e) {
      // 503: file storage is off, so nothing was saved.
      if (isApiError(e) && e.status !== 503 && isUnsure(e)) onUnsure();
      else if (isApiError(e) && e.status === 409) onChanged();
    } finally {
      sending.current = false;
    }
  };

  return (
    <AdminModal title="Upload document" onClose={() => !busy && onClose()}>
      <FocusKeep>
        {types.isPending ? (
          <AdminLoading rows={3} />
        ) : types.isError ? (
          <AdminError message={errorMessage(types.error)} onRetry={() => void types.refetch()} />
        ) : (
          <form onSubmit={(e) => void handleSubmit(send)(e)} noValidate className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <Select control={control} name="type" label="Document type" required placeholder="Choose..." className="sm:col-span-2" disabled={busy} options={types.data[ownerType].map((t) => ({ value: t.key, label: t.label }))} />
            <TextInput control={control} name="documentNumber" label="Document number" className="sm:col-span-2" readOnly={busy} />
            <DatePicker control={control} name="issueDate" label="Issue date" max={indiaDay()} readOnly={busy} />
            <DatePicker control={control} name="expiryDate" label="Expiry date" required={EXPIRY_REQUIRED.includes(picked)} min={indiaDay()} readOnly={busy} />
            <FileField control={control} name="file" label="Front file" required disabled={busy} />
            <FileField control={control} name="back" label="Back file" disabled={busy} />
            <FormError className="sm:col-span-2">{upload.isError ? uploadError(upload.error) : ""}</FormError>
            <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
              <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto" disabled={busy}>
                {busy ? "Uploading..." : "Upload"}
              </Button>
              <Button size="none" className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </FocusKeep>
    </AdminModal>
  );
}
