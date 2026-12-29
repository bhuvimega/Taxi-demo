"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RecordView } from "@/features/admin/components/RecordView";
import { useAdminQuery } from "@/features/admin";
import type { Row } from "@/features/admin/utils/rows";
import { isObj, pick, str } from "@/shared/utils/pick";

/** The API docs do not show a queue row, so its booking reference is looked up under its likely names. */
const referenceOf = (row: Row) => str(pick(row, ["reference", "bookingReference", "booking.reference"]));

export default function Page() {
  const { data, rows, loading, error, reload } = useAdminQuery("admin/dispatch/queue");
  // An answer the table cannot read (no list in it, or no reference on its rows) is shown field by field, never as "empty".
  const unread =
    rows.length > 0
      ? !rows.some(referenceOf)
      : isObj(data) && !["items", "data", "results", "rows"].some((key) => Array.isArray(data[key]));

  return (
    <div className="space-y-5">
      <PageHeader title="Dispatch" description="Bookings waiting for a vendor, driver or vehicle. Open one to dispatch it." />

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <div className="space-y-3">
            {(rows.length > 0 ? rows : [data]).map((record, i) => (
              <div key={i} className="panel min-w-0 p-4 sm:p-6">
                <RecordView data={record} />
              </div>
            ))}
          </div>
        ) : (
          <DataTable
            rows={rows}
            preferred={[
              "reference",
              "bookingReference",
              "booking.reference",
              "status",
              "pickup.address",
              "drop.address",
              "pickupAt",
              "fare.total",
            ]}
            empty="No bookings are waiting for dispatch."
            actions={(row) => {
              const reference = referenceOf(row);
              return reference ? (
                <Link className={rowActionClass} href={`/admin/bookings/${encodeURIComponent(reference)}#dispatch`}>
                  Open
                </Link>
              ) : null;
            }}
          />
        )}
      </div>
    </div>
  );
}
