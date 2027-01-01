"use client";
import { useState } from "react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RecordView } from "@/features/admin/components/RecordView";
import { RetryRefund } from "@/features/admin/components/RetryRefund";
import { useAdminRefunds } from "@/features/admin";
import { canRetry, REFUND_STATUSES, withRupees } from "@/features/admin/utils/refunds";
import type { Row } from "@/features/admin/utils/rows";
import { Button } from "@/components/common/Button";
import { Select } from "@/components/form";

export default function Page() {
  const { rows, records, unread, loading, error, reload, status, control, search, refresh } = useAdminRefunds();
  const [viewing, setViewing] = useState<Row | null>(null);
  const [retrying, setRetrying] = useState<Row | null>(null);
  const [held, setHeld] = useState<unknown[]>([]); // ids whose retry may have gone through: no second try until refreshed
  const [done, setDone] = useState("");
  const [refreshError, setRefreshError] = useState("");

  const refreshList = () => {
    setRefreshError("");
    refresh().then(
      () => setHeld([]),
      () => setRefreshError("The list could not be refreshed. Please try again."),
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Refunds" description="Money going back to customers. A failed refund can be retried." />
      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:p-5">
        <Select control={control} name="status" label="Status" placeholder="All" options={REFUND_STATUSES} />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
          Search
        </Button>
      </form>

      {held.length > 0 && (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
          <p>A retry may have gone through. Refresh the list and check the status before trying again.{refreshError && ` ${refreshError}`}</p>
          <Button size="none" className="h-11 shrink-0 rounded-lg px-4" onClick={refreshList}>
            Refresh list
          </Button>
        </div>
      )}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <AdminError message="The list could not be read." onRetry={reload} />
        ) : (
          <DataTable
            key={status}
            rows={rows}
            preferred={["reference", "amount", "status", "createdAt", "failureReason"]}
            empty="No refunds found."
            actions={(row) => (
              <div className="flex gap-2 [&>*]:flex-1">
                <button className={rowActionClass} onClick={() => setViewing(records[rows.indexOf(row)])}>
                  View
                </button>
                {canRetry(row) && !held.includes(row.id) && (
                  <button
                    className={rowActionClass}
                    onClick={() => {
                      setDone("");
                      setRetrying(row);
                    }}
                  >
                    Retry refund
                  </button>
                )}
              </div>
            )}
          />
        )}
      </div>

      {viewing && (
        <AdminModal title="Refund details" onClose={() => setViewing(null)}>
          <RecordView data={withRupees(viewing)} />
        </AdminModal>
      )}

      {retrying && (
        <RetryRefund
          refund={retrying}
          onClose={() => setRetrying(null)}
          onDone={() => {
            setDone("Retry sent. Check the status in the list.");
            setRetrying(null);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => setHeld((ids) => [...ids, retrying.id])}
        />
      )}
    </div>
  );
}
