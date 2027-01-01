"use client";

import { useEffect, useRef } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { RecordView } from "@/features/admin/components/RecordView";
import { assignFields, offerFields } from "@/features/admin/schemas/specs";
import { dispatchBlocks, dispatchView } from "@/features/admin/utils/dispatch";
import { useAdminDispatch } from "../hooks/use-admin-pages";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { Select } from "@/components/form";
import { isObj } from "@/shared/utils/pick";

/**
 * One booking's dispatch state and its actions (auto, offer to a vendor, assign a driver and vehicle).
 * `path` is the booking, e.g. "admin/bookings/GCX1". `ready` = the content above has loaded, so #dispatch can be scrolled to.
 */
export function BookingDispatch({ path, ready, status }: { path: string; ready: boolean; status: string | null }) {
  const d = useAdminDispatch(path);
  const blocked = dispatchBlocks(status, d.data);
  const section = useRef<HTMLElement>(null);
  const scroll = ready && !d.loading;

  // The queue links to #dispatch, but the section moves down while the booking above it loads.
  useEffect(() => {
    if (scroll && window.location.hash === "#dispatch") section.current?.scrollIntoView();
  }, [scroll]);

  return (
    <section ref={section} id="dispatch" className="panel min-w-0 p-4 sm:p-6">
      <h2 className="mb-3 font-semibold">Dispatch</h2>
      {d.loading ? (
        <AdminLoading rows={2} />
      ) : d.error ? (
        <AdminError message={d.error} onRetry={d.reload} />
      ) : d.data === null || (isObj(d.data) && Object.keys(d.data).length === 0) ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No dispatch details
        </p>
      ) : (
        <RecordView data={dispatchView(d.data) ?? {}} />
      )}

      <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap">
        <Button size="none" className="h-11 rounded-xl px-5" disabled={d.busy || blocked.offer !== ""} onClick={() => d.open("auto")}>
          {d.autoBusy ? "Sending..." : "Auto dispatch"}
        </Button>
        <Button size="none" className="h-11 rounded-xl px-5" disabled={d.busy || blocked.offer !== ""} onClick={() => d.open("offer")}>
          Offer to vendor
        </Button>
        <Button size="none" className="h-11 rounded-xl px-5" disabled={d.busy || blocked.assign !== ""} onClick={() => d.open("assign")}>
          Assign driver and vehicle
        </Button>
      </div>
      {[...new Set([blocked.offer, blocked.assign])].filter(Boolean).map((why) => (
        <p key={why} className="mt-2 text-sm text-muted-foreground">
          {why}
        </p>
      ))}
      <FormError className="mt-3">{d.autoError}</FormError>
      {d.done && (
        <p role="status" className="mt-3 rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {d.done}
        </p>
      )}

      {d.action === "auto" && (
        <AdminModal title="Auto dispatch" onClose={d.close}>
          <p className="text-sm text-muted-foreground">Offer this booking to a vendor automatically?</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={d.auto}>
              Confirm
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" onClick={d.close}>
              Cancel
            </Button>
          </div>
        </AdminModal>
      )}

      {d.action === "offer" && (
        <AdminModal title="Offer to vendor" onClose={d.close}>
          <EntityForm spec={offerFields} submitLabel="Send offer" onSubmit={d.offer} onDone={d.close} onCancel={d.close} />
        </AdminModal>
      )}

      {d.action === "assign" && (
        <AdminModal title="Assign driver and vehicle" onClose={d.close}>
          <div className="mb-5">
            <Select
              control={d.control}
              name="vendorId"
              label="Vendor"
              required
              placeholder={d.vendors.loading ? "Loading..." : "Choose..."}
              disabled={d.vendors.loading || d.busy}
              error={d.vendors.error || undefined}
              options={d.vendors.options}
            />
          </div>
          {/* The driver and vehicle lists belong to one vendor, so another vendor starts the form again. */}
          {d.vendorId && (
            <EntityForm
              key={d.vendorId}
              spec={assignFields(d.vendorId)}
              submitLabel="Assign"
              onSubmit={d.assign}
              onDone={d.close}
              onCancel={d.close}
            />
          )}
        </AdminModal>
      )}
    </section>
  );
}
