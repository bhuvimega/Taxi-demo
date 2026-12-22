"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { useAdminBookings } from "@/features/admin";
import { BOOKING_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Button } from "@/components/common/Button";
import { DatePicker, Select, TextInput } from "@/components/form";

export default function Page() {
  const { rows, loading, error, reload, control, search, rangeError, rangeKey, clearDates } = useAdminBookings();

  return (
    <div className="space-y-5">
      <PageHeader title="Bookings" description="Search and open any booking." />
      <form
        onSubmit={search}
        noValidate
        className="panel grid gap-3 p-4 sm:p-5 sm:grid-cols-2 sm:items-start lg:grid-cols-3"
      >
        <Select
          control={control}
          name="status"
          label="Status"
          placeholder="All"
          options={BOOKING_STATUSES.map((s) => ({
            value: s,
            label: humanize(s),
          }))}
        />
        <TextInput
          control={control}
          name="reference"
          label="Reference"
          placeholder="GCX..."
        />
        <TextInput
          control={control}
          name="mobile"
          label="Mobile"
          type="tel"
          placeholder="+91..."
        />
        <DatePicker control={control} name="from" label="From" mode="date" variant="themed" />
        <DatePicker control={control} name="to" label="To" mode="date" variant="themed" error={rangeError} />
        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:justify-end lg:col-span-1 lg:pt-6">
          <Button
            type="submit"
            size="none"
            className="h-12 w-full rounded-xl px-6 sm:w-auto lg:flex-1"
          >
            Search
          </Button>
          <Button
            variant="light"
            size="none"
            className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto lg:flex-1"
            onClick={clearDates}
          >
            Clear
          </Button>
        </div>
      </form>
      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : (
          <DataTable
            key={rangeKey}
            rows={rows}
            preferred={[
              "reference",
              "status",
              "pickup.address",
              "drop.address",
              "pickupAt",
              "fare.total",
              "passenger.mobile",
            ]}
            empty="No bookings match."
            actions={(row) =>
              typeof row.reference === "string" ? (
                <Link
                  className={rowActionClass}
                  href={`/admin/bookings/${encodeURIComponent(row.reference)}`}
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
