"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { FormError } from "@/components/common/FormError";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { requiredReasonFields } from "@/features/admin/schemas/specs";
import { pretty } from "@/features/admin/utils/rows";
import VendorDocuments from "@/features/documents/components/VendorDocuments";
import { Photo } from "@/features/photos/components/Photo";
import { PhotoActions } from "@/features/photos/components/PhotoActions";
import { queryKeys } from "@/shared/api/query-keys";
import { GOCABXI_API } from "@/shared/endpoints";
import { useVendorDriver } from "../hooks/use-vendor-drivers";

export default function VendorDriver({ id }: { id: string }) {
  const v = useVendorDriver(id);
  const loaded = !v.loading && !v.error && !v.empty;

  return (
    <div className="space-y-5">
      <PageHeader
        title={v.name}
        back={
          <Link href="/vendor/drivers" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All drivers
          </Link>
        }
        actions={
          loaded && (
            <Button size="none" className="h-11 rounded-xl px-5" disabled={v.formLoading} onClick={() => v.open("edit")}>
              Edit details
            </Button>
          )
        }
      />

      {v.loading || v.error ? (
        <div className="panel p-4 sm:p-6">
          {v.loading ? <AdminLoading /> : <AdminError message={v.error} onRetry={v.reload} />}
        </div>
      ) : v.empty ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No driver details
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {v.status && <Chip tone={statusTone(v.status)}>{pretty(v.status)}</Chip>}
            {v.warning && <Chip tone="danger">{v.warning}</Chip>}
          </div>
          {v.reason && (
            <p className="break-words rounded-xl bg-muted px-4 py-3 text-sm font-semibold">{v.reason}</p>
          )}

          <section className="panel flex min-w-0 flex-col items-center gap-4 p-4 sm:flex-row sm:p-6" aria-label="Photo">
            <Photo kind="driver" name={v.name} url={v.photo} reload={v.reload} />
            <PhotoActions path={GOCABXI_API.vendor.driverPhoto(id)} scope="customer" invalidates={[queryKeys.vendor.drivers()]} hasPhoto={v.photo !== ""} />
          </section>

          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={v.shown} />
          </div>

          <section className="panel min-w-0 p-4 sm:p-6">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold">Vehicles</h2>
              {!v.deactivated && (
                <Button size="none" className="h-11 rounded-xl px-5" disabled={v.vehiclesLoading || v.unlinking || !v.active || !v.canLink} onClick={() => v.open("link")}>
                  Link a vehicle
                </Button>
              )}
            </div>
            <FormError className="mb-3">{v.vehiclesError || v.unlinkError}</FormError>
            {!v.deactivated && !v.active && (
              <p className="mb-3 text-sm text-muted-foreground">Vehicles can be linked only when the driver is Active.</p>
            )}
            {v.active && !v.vehiclesLoading && !v.vehiclesError && !v.canLink && (
              <p className="mb-3 text-sm text-muted-foreground">No other active vehicle to link.</p>
            )}
            {v.linked.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
                No vehicles linked yet
              </p>
            ) : (
              <ul className="divide-y">
                {v.linked.map((vehicle) => (
                  <li key={vehicle.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0 break-words text-sm font-semibold">{vehicle.label}</span>
                    <Button size="none" className="h-11 shrink-0 rounded-xl px-5" disabled={v.unlinking} onClick={() => v.askUnlink(vehicle)}>
                      Unlink
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <VendorDocuments ownerType="driver" ownerId={id} />

          {!v.deactivated && (
            <div className="panel p-4 sm:p-6">
              <h2 className="mb-4 font-semibold">Actions</h2>
              <Button variant="light" size="none" className="h-11 w-full rounded-xl bg-destructive px-5 text-background hover:bg-destructive/90 sm:w-auto" onClick={() => v.open("deactivate")}>
                Deactivate
              </Button>
            </div>
          )}
        </>
      )}

      {v.action === "edit" && (
        <AdminModal title={`Edit: ${v.name}`} onClose={v.close}>
          <EntityForm spec={v.fields} row={v.row} submitLabel="Save changes" onSubmit={v.update} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "link" && (
        <AdminModal title={`Link a vehicle: ${v.name}`} onClose={v.close}>
          <EntityForm spec={v.linkFields} submitLabel="Link vehicle" onSubmit={v.link} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "unlink" && v.unlinkTarget && (
        <AdminModal title="Unlink vehicle" onClose={v.close}>
          <p className="break-words text-sm text-muted-foreground">Unlink {v.unlinkTarget.label} from {v.name}?</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={v.unlink}>
              Confirm
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" onClick={v.close}>
              Cancel
            </Button>
          </div>
        </AdminModal>
      )}

      {v.action === "deactivate" && (
        <AdminModal title={`Deactivate: ${v.name}`} onClose={v.close}>
          <EntityForm spec={requiredReasonFields} submitLabel="Deactivate" onSubmit={v.deactivate} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}
    </div>
  );
}
