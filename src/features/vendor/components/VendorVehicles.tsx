"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/common/Button";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { useVendorVehicles } from "../hooks/use-vendor-vehicles";

export default function VendorVehicles() {
  const v = useVendorVehicles();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vehicles"
        actions={
          <Button size="none" className="h-11 rounded-xl px-5" disabled={v.formLoading} onClick={v.add}>
            <Plus className="size-4" aria-hidden="true" />
            Add vehicle
          </Button>
        }
      />

      <p className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-text">
        New vehicles are checked by GoCabxi before they can be used for bookings.
      </p>

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {v.loading ? (
          <AdminLoading />
        ) : v.error ? (
          <AdminError message={v.error} onRetry={v.reload} />
        ) : (
          <DataTable
            rows={v.rows}
            preferred={["registrationNumber", "makeAndModel", "category", "fuel", "seats", "status", "nearestExpiry"]}
            empty="No vehicles yet."
            actions={(row) =>
              typeof row.id === "string" || typeof row.id === "number" ? (
                <Link className={rowActionClass} href={`/vendor/vehicles/${encodeURIComponent(row.id)}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {v.adding && (
        <AdminModal title="Add vehicle" onClose={v.close}>
          <EntityForm spec={v.fields} submitLabel="Add vehicle" onSubmit={v.create} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}
    </div>
  );
}
