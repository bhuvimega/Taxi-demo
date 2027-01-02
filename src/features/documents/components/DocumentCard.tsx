"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { formatDateLong, formatWhen } from "@/shared/utils/format-date";
import type { FileSide, OwnerDocument } from "../types/document.types";
import { expiryWarning, STATUSES } from "../utils/documents";

type Props = {
  document: OwnerDocument;
  onView: (side: FileSide) => void;
  /** Extra details shown under the title (the queue's owner and vendor). */
  about?: ReactNode;
  actions?: ReactNode;
};

const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? formatDateLong(v) : "-");

/** One document, for the vendor and the admin. */
export function DocumentCard({ document: d, onView, about, actions }: Props) {
  const status = STATUSES[d.status];
  const warning = expiryWarning(d);

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-base font-semibold">{d.typeLabel}</h3>
        <div className="flex flex-wrap gap-2">
          <Chip tone={status?.tone ?? "muted"}>{status?.label ?? d.status}</Chip>
          {warning && <Chip tone={warning === "Expired" ? "danger" : "highlight"}>{warning}</Chip>}
        </div>
      </div>
      {about}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        {[
          ["Number", d.documentNumber || "-"],
          ["Uploaded", formatWhen(d.uploadedAt)],
          ["Issue date", date(d.issueDate)],
          ["Expiry date", date(d.expiryDate)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="break-words [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      {d.status === "rejected" && d.rejectionReason && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive [overflow-wrap:anywhere]">
          <span className="font-semibold">Reason: </span>
          {d.rejectionReason}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 [&>*]:flex-1">
        {d.files.map((f) => (
          <Button key={f.side} size="none" className="h-11 rounded-xl bg-muted px-4 text-sm text-foreground hover:bg-muted/70" onClick={() => onView(f.side)}>
            View {f.side}
          </Button>
        ))}
        {actions}
      </div>
    </li>
  );
}
