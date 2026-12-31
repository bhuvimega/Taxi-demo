"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/common/Button";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { useVendorDrivers } from "../hooks/use-vendor-drivers";

export default function VendorDrivers() {
  const v = useVendorDrivers();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Drivers"
        actions={
          <Button size="none" className="h-11 rounded-xl px-5" disabled={v.formLoading} onClick={v.add}>
            <Plus className="size-4" aria-hidden="true" />
            Add driver
          </Button>
        }
      />

      <p className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-text">
        New drivers are checked by GoCabxi before they can be assigned to bookings.
      </p>

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {v.loading ? (
          <AdminLoading />
        ) : v.error ? (
          <AdminError message={v.error} onRetry={v.reload} />
        ) : (
          <DataTable
            rows={v.rows}
            preferred={["fullName", "mobile", "licenseCategory", "licenseExpiry", "status", "vehicles", "warning"]}
            empty="No drivers yet."
            actions={(row) =>
              typeof row.id === "string" || typeof row.id === "number" ? (
                <Link className={rowActionClass} href={`/vendor/drivers/${encodeURIComponent(row.id)}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {v.adding && (
        <AdminModal title="Add driver" onClose={v.close}>
          <EntityForm spec={v.fields} submitLabel="Add driver" onSubmit={v.create} onDone={v.close} onCancel={v.close} />
        </AdminModal>
      )}
    </div>
  );
}
