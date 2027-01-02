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
import { useVendorVehicle } from "../hooks/use-vendor-vehicles";

export default function VendorVehicle({ id }: { id: string }) {
  const v = useVendorVehicle(id);
  const loaded = !v.loading && !v.error && !v.empty;

  return (
    <div className="space-y-5">
      <PageHeader
        title={v.name}
        back={
          <Link href="/vendor/vehicles" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All vehicles
          </Link>
        }
        actions={
          loaded && (
            <Button size="none" className="h-11 rounded-xl px-5" disabled={v.formLoading || v.busy} onClick={() => v.open("edit")}>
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
          No vehicle details
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {v.status && <Chip tone={statusTone(v.status)}>{pretty(v.status)}</Chip>}
            {v.inMaintenance && <Chip tone="highlight">Off the road for maintenance</Chip>}
          </div>
          {v.reason && (
            <p className="break-words rounded-xl bg-muted px-4 py-3 text-sm font-semibold">{v.reason}</p>
          )}

          <section className="panel flex min-w-0 flex-col items-center gap-4 p-4 sm:flex-row sm:p-6" aria-label="Photo">
            <Photo kind="vehicle" name={v.name} url={v.photo} reload={v.reload} />
            <PhotoActions path={GOCABXI_API.vendor.vehiclePhoto(id)} scope="customer" invalidates={[queryKeys.vendor.vehicles()]} hasPhoto={v.photo !== ""} />
          </section>

          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={v.shown} />
          </div>

          <VendorDocuments ownerType="vehicle" ownerId={id} />

          {!v.deactivated && (
            <div className="panel p-4 sm:p-6">
              <h2 className="mb-4 font-semibold">Actions</h2>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="none" className="h-11 rounded-xl px-5" disabled={v.busy} onClick={v.toggleRoad}>
                  {v.busy ? "Saving..." : v.inMaintenance ? "Put back" : "Take off the road"}
                </Button>
                <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-5 text-background hover:bg-destructive/90" disabled={v.busy} onClick={() => v.open("deactivate")}>
                  Deactivate
                </Button>
              </div>
              <FormError className="mt-3">{v.roadError}</FormError>
            </div>
          )}
        </>
      )}

      {v.action === "edit" && (
        <AdminModal title={`Edit: ${v.name}`} onClose={v.close}>
          <EntityForm spec={v.fields} row={v.row} submitLabel="Save changes" onSubmit={v.update} onDone={v.close} onCancel={v.close} />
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
