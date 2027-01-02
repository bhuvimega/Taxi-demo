"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Chip } from "@/components/common/Chip";
import { Select } from "@/components/form";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { rowActionClass } from "@/features/admin/components/DataTable";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { useDocumentQueue, useFileLink } from "../hooks/use-documents";
import { adminBase, OWNER_LABELS, ownerIdOf, ownerPage, STATUSES } from "../utils/documents";
import { DocumentCard } from "./DocumentCard";
import { FileViewer } from "./FileViewer";
import { useReview } from "./Review";

/** The most rows the API sends. */
const LIMIT = 500;

const STATUS_OPTIONS = Object.entries(STATUSES).map(([value, s]) => ({ value, label: s.label }));
const OWNER_OPTIONS = Object.entries(OWNER_LABELS).map(([value, label]) => ({ value, label }));

/** Admin → Documents: every owner's documents by status, oldest first. The filters are kept in the address. */
export default function DocumentQueue() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const asked = { status: params.get("status") ?? "", ownerType: params.get("ownerType") ?? "" };
  const status = STATUS_OPTIONS.some((o) => o.value === asked.status) ? asked.status : "pending";
  const ownerType = OWNER_OPTIONS.some((o) => o.value === asked.ownerType) ? asked.ownerType : "";
  const { control } = useForm({ values: { status, ownerType } });
  const list = useDocumentQueue(status, ownerType);
  const file = useFileLink("admin");
  const review = useReview();

  const filter = (next: { status: string; ownerType: string }) => {
    const query = new URLSearchParams();
    if (next.status !== "pending") query.set("status", next.status);
    if (next.ownerType) query.set("ownerType", next.ownerType);
    const text = query.toString();
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Documents" description="Documents sent by vendors, oldest first. Verifying a document does not approve the driver, vehicle or vendor." />

      <div className="panel grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
        <Select control={control} name="status" label="Status" options={STATUS_OPTIONS} onValueChange={(v) => filter({ status: v, ownerType })} />
        <Select control={control} name="ownerType" label="Owner type" placeholder="All" options={OWNER_OPTIONS} onValueChange={(v) => filter({ status, ownerType: v })} />
      </div>

      <div>
        {review.notices}
        {list.loading ? (
          <AdminLoading />
        ) : list.error ? (
          <AdminError message={list.error} onRetry={list.reload} />
        ) : list.documents.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">No documents found.</p>
        ) : (
          <>
            {list.documents.length >= LIMIT && <p className="mb-3 text-sm font-semibold">Showing the first {LIMIT}</p>}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.documents.map((d) => (
                <DocumentCard
                  key={d.id}
                  document={d}
                  onView={(side) => d.ownerType && file.open({ document: d, side, base: adminBase(d.ownerType, ownerIdOf(d)) })}
                  about={
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {d.ownerType && <Chip tone="muted">{OWNER_LABELS[d.ownerType]}</Chip>}
                      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{d.vendorName || "-"}</span>
                      {d.ownerType && ownerPage(d) && (
                        <Link href={ownerPage(d)} className={`${rowActionClass} ml-auto`}>
                          Open {OWNER_LABELS[d.ownerType].toLowerCase()}
                        </Link>
                      )}
                    </div>
                  }
                  actions={review.actions(d)}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {review.dialog}
      <FileViewer file={file} />
    </div>
  );
}
