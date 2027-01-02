"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use, useState } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { RecordView } from "@/features/admin/components/RecordView";
import { commercialTermsFields, reasonFields, requiredReasonFields } from "@/features/admin/schemas/specs";
import { useAdminQuery, useAdminVendorForms } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RecordActions, type RecordAction } from "@/features/admin/components/RecordActions";
import { Button } from "@/components/common/Button";
import { get, isObj, str } from "@/shared/utils/pick";
import AdminDocuments from "@/features/documents/components/AdminDocuments";

/** POST /admin/vendors/{id}/<key>. Reviewing sends nothing; turning a vendor away needs a reason. */
const ACTIONS: RecordAction[] = [
  { key: "review", label: "Start review", tone: "neutral", spec: [] },
  { key: "approve", label: "Approve", tone: "go", spec: reasonFields },
  { key: "activate", label: "Activate", tone: "go", spec: reasonFields },
  { key: "reject", label: "Reject", tone: "stop", spec: requiredReasonFields },
  { key: "suspend", label: "Suspend", tone: "stop", spec: requiredReasonFields },
  { key: "deactivate", label: "Deactivate", tone: "stop", spec: requiredReasonFields },
];

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const path = `admin/vendors/${encodeURIComponent(id)}`;
  const { data, loading, error, reload } = useAdminQuery(path);
  const [editing, setEditing] = useState<"details" | "terms" | null>(null);
  const { fields, row, shown, terms, termsRows, update, saveTerms } = useAdminVendorForms(path, data);
  const loaded = !loading && !error && isObj(data) && Object.keys(data).length > 0;
  const close = () => setEditing(null);
  const name = str(get(data, "displayName")) ?? "Vendor";

  return (
    <div className="space-y-5">
      <PageHeader
        title={name}
        actions={
          loaded && (
            <Button size="none" className="h-11 rounded-xl px-5" onClick={() => setEditing("details")}>
              Edit details
            </Button>
          )
        }
        back={
          <Link href="/admin/vendors" className="link-muted inline-flex min-h-10 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All vendors
          </Link>
        }
      />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : !isObj(data) || Object.keys(data).length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No vendor details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={shown} />
          </div>

          <section className="panel min-w-0 p-4 sm:p-6">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold">Commission</h2>
              <Button size="none" className="h-11 rounded-xl px-5" disabled={terms.loading} onClick={() => setEditing("terms")}>
                {termsRows.length > 0 ? "Change commission" : "Set commission"}
              </Button>
            </div>
            {terms.loading ? (
              <AdminLoading rows={2} />
            ) : terms.error ? (
              <AdminError message={terms.error} onRetry={terms.reload} />
            ) : termsRows.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
                No commission set yet
              </p>
            ) : (
              <div className="divide-y">
                {termsRows.map((t, i) => (
                  <div key={String(t.id ?? i)} className="py-3 first:pt-0 last:pb-0">
                    <RecordView data={t} />
                  </div>
                ))}
              </div>
            )}
          </section>

          <AdminDocuments ownerType="vendor" ownerId={id} />

          <RecordActions actions={ACTIONS} path={path} name={name} />
        </>
      )}

      {editing === "details" && (
        <AdminModal title={`Edit: ${name}`} onClose={close}>
          <EntityForm spec={fields} row={row} submitLabel="Save changes" onSubmit={update} onDone={close} onCancel={close} />
        </AdminModal>
      )}

      {editing === "terms" && (
        <AdminModal title={`Commission: ${name}`} onClose={close}>
          <EntityForm
            spec={commercialTermsFields}
            row={termsRows.length === 1 ? termsRows[0] : null}
            submitLabel="Save commission"
            onSubmit={saveTerms}
            onDone={close}
            onCancel={close}
          />
        </AdminModal>
      )}
    </div>
  );
}
