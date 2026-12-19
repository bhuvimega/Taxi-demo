"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable } from "@/features/admin/components/DataTable";
import { useAdminPayments } from "@/features/admin";
import { PAYMENT_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Button } from "@/components/common/Button";
import { Select, TextInput } from "@/components/form";

export default function Page() {
  const { rows, loading, error, reload, control, search } = useAdminPayments();

  return (
    <div className="space-y-5">
      <PageHeader title="Payments" description="Filter payments by status or booking." />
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
          options={PAYMENT_STATUSES.map((s) => ({
            value: s,
            label: humanize(s),
          }))}
        />
        <TextInput
          control={control}
          name="reference"
          label="Booking reference"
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
            rows={rows}
            preferred={[
              "reference",
              "bookingReference",
              "status",
              "amount",
              "method",
              "createdAt",
            ]}
          />
        )}
      </div>
    </div>
  );
}
