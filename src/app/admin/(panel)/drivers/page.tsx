"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { useAdminDrivers } from "@/features/admin";
import { DRIVER_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Select, TextInput } from "@/components/form";

export default function Page() {
  const { rows, loading, error, reload, control, filterKey, vendors } = useAdminDrivers();

  return (
    <div className="space-y-5">
      <PageHeader title="Drivers" description="Drivers added by vendors. Open one to approve, reject or suspend." />

      <form
        onSubmit={(e) => e.preventDefault()}
        noValidate
        className="panel grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4"
      >
        <Select
          control={control}
          name="status"
          label="Status"
          placeholder="All"
          options={DRIVER_STATUSES.map((s) => ({
            value: s,
            label: humanize(s),
          }))}
        />
        <Select
          control={control}
          name="vendorId"
          label="Vendor"
          placeholder={vendors.loading ? "Loading..." : "All"}
          disabled={vendors.loading}
          error={vendors.error || undefined}
          options={vendors.options}
        />
        <Select
          control={control}
          name="expiringWithinDays"
          label="Licence expiring"
          placeholder="Any time"
          options={["7", "30", "90"].map((days) => ({
            value: days,
            label: `Within ${days} days`,
          }))}
        />
        <TextInput
          control={control}
          name="q"
          label="Search"
          placeholder="Name, mobile or licence"
        />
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
              "fullName",
              "mobile",
              "status",
              "licenseNumber",
              "licenseCategory",
              "licenseExpiry",
              "vendor.displayName",
              "createdAt",
            ]}
            empty="No drivers found."
            actions={(row) =>
              typeof row.id === "string" || typeof row.id === "number" ? (
                <Link
                  className={rowActionClass}
                  href={`/admin/drivers/${encodeURIComponent(row.id)}`}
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
