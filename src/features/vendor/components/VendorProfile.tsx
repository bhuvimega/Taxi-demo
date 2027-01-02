"use client";

import { Button } from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import { FormError } from "@/components/common/FormError";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import VendorDocuments from "@/features/documents/components/VendorDocuments";
import { useVendorProfile } from "../hooks/use-vendor-profile";

export default function VendorProfile() {
  const v = useVendorProfile();
  const { loading, error, notVendor, reload, empty, shown } = v;
  const loaded = !loading && !error && !empty;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendor details"
        actions={
          loaded && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button size="none" className="h-11 rounded-xl px-5" disabled={v.sending} onClick={() => v.open("edit")}>
                Edit details
              </Button>
              {v.canSubmit && (
                <Button size="none" className="h-11 rounded-xl px-5" disabled={v.sending} onClick={() => v.open("submit")}>
                  {v.sending ? "Submitting..." : "Submit for approval"}
                </Button>
              )}
            </div>
          )
        }
      />

      {loaded && v.notice && (
        <p
          className={`rounded-xl px-4 py-3 text-sm font-semibold break-words ${v.stopped ? "bg-destructive/10 text-destructive" : "bg-brand-light text-brand-text"}`}
        >
          {v.notice}
        </p>
      )}
      {v.sent && (
        <p role="status" className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-text">
          {v.sent}
        </p>
      )}
      <FormError>{v.sendError}</FormError>

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? (
            <AdminLoading />
          ) : notVendor ? (
            <AdminError message={`This mobile number is not a vendor account. ${error} Log out to use another number.`} />
          ) : (
            <AdminError message={error} onRetry={reload} />
          )}
        </div>
      ) : empty ? (
        <EmptyState title="No vendor details" />
      ) : (
        <div className="panel min-w-0 p-4 sm:p-6">
          <RecordView data={shown} />
        </div>
      )}

      {loaded && <VendorDocuments ownerType="vendor" />}

      {v.action === "edit" && (
        <AdminModal title="Edit details" onClose={v.close}>
          <EntityForm spec={v.fields} row={v.row} submitLabel="Save changes" onSubmit={v.update} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "submit" && (
        <AdminModal title="Submit for approval" onClose={v.close}>
          <p className="text-sm text-muted-foreground">Submit your details for review? You may not be able to edit them while we review.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={v.send}>
              Confirm
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" onClick={v.close}>
              Cancel
            </Button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}
