"use client";

import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { ChangeList } from "@/features/bookings/components/ChangeList";
import { readChanges } from "@/features/bookings/utils/reschedule";
import { useAdminQuery } from "../hooks/use-admin";
import { GOCABXI_API } from "@/shared/endpoints";

/** The booking's history of changes, read only. */
export function BookingChanges({ reference }: { reference: string }) {
  const { data, loading, error, reload } = useAdminQuery(GOCABXI_API.admin.changes(reference));
  const changes = readChanges(data);

  return (
    <section className="panel min-w-0 p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">Changes</h2>
      {loading ? (
        <AdminLoading rows={2} />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : changes.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">No changes yet</p>
      ) : (
        <ChangeList changes={changes} showBy />
      )}
    </section>
  );
}
