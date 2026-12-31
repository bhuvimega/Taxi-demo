"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RecordView } from "@/features/admin/components/RecordView";
import { useAdminTrips } from "@/features/admin";
import { withoutSecrets } from "@/features/admin/utils/trip";
import { TRIP_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Select } from "@/components/form";

export default function Page() {
  const { data, rows, records, unread, loading, error, reload, control, filterKey } = useAdminTrips();

  return (
    <div className="space-y-5">
      <PageHeader title="Trips" description="Trips of assigned bookings. Open one to follow it or to step in." />

      <form
        onSubmit={(e) => e.preventDefault()}
        noValidate
        className="panel grid gap-3 p-4 sm:grid-cols-2 sm:p-5"
      >
        <Select
          control={control}
          name="status"
          label="Status"
          placeholder="All"
          options={TRIP_STATUSES.map((s) => ({
            value: s,
            label: humanize(s),
          }))}
        />
        <Select
          control={control}
          name="openException"
          label="Exceptions"
          placeholder="All trips"
          options={[{ value: "true", label: "Open exception only" }]}
        />
      </form>
      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <div className="space-y-3">
            {(records.length > 0 ? records : [data]).map((record, i) => (
              <div key={i} className="panel min-w-0 p-4 sm:p-6">
                <RecordView data={withoutSecrets(record)} />
              </div>
            ))}
          </div>
        ) : (
          <DataTable
            key={filterKey}
            rows={rows}
            preferred={["reference", "status", "pickupAddress", "dropAddress", "driver", "vehicle", "pickupAt"]}
            empty="No trips found."
            actions={(row) =>
              typeof row.reference === "string" ? (
                <Link
                  className={rowActionClass}
                  href={`/admin/trips/${encodeURIComponent(row.reference)}`}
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
