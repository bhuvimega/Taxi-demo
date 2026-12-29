"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { useAdminVendors } from "@/features/admin";
import { VENDOR_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Button } from "@/components/common/Button";
import { Select, TextInput } from "@/components/form";

export default function Page() {
  const { rows, loading, error, reload, control, search, filterKey, adding, add, close, fields, create } = useAdminVendors();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendors"
        description="Businesses that provide cabs and drivers."
        actions={
          <Button size="none" className="h-11 rounded-xl px-5" onClick={add}>
            <Plus className="size-4" aria-hidden="true" />
            Add new
          </Button>
        }
      />

      {adding && (
        <AdminModal title="Add a vendor" onClose={close}>
          <EntityForm spec={fields} submitLabel="Create" onSubmit={create} onDone={close} onCancel={close} />
        </AdminModal>
      )}

      <form
        onSubmit={search}
        noValidate
        className="panel grid gap-3 p-4 sm:p-5 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto] sm:items-end"
      >
        <Select
          control={control}
          name="status"
          label="Status"
          placeholder="All"
          options={VENDOR_STATUSES.map((s) => ({
            value: s,
            label: humanize(s),
          }))}
        />
        <TextInput
          control={control}
          name="q"
          label="Search"
          placeholder="Name or mobile"
        />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
          Search
        </Button>
      </form>
      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : (
          <DataTable
            key={filterKey}
            rows={rows}
            preferred={[
              "displayName",
              "contactName",
              "mobile",
              "status",
              "businessType",
              "email",
              "createdAt",
            ]}
            empty="No vendors found."
            actions={(row) =>
              typeof row.id === "string" || typeof row.id === "number" ? (
                <Link
                  className={rowActionClass}
                  href={`/admin/vendors/${encodeURIComponent(row.id)}`}
                >
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>
    </div>
  );
}
