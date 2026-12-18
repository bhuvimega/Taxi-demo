"use client";
import Link from "next/link";
import { DataTable } from "@/features/admin/components/DataTable";
import { useAdminBookings } from "@/features/admin";
import { BOOKING_STATUSES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Button } from "@/components/common/Button";
import { Select, TextInput } from "@/components/form";
import { FormError } from "@/components/common/FormError";

export default function Page() {
  const { rows, loading, error, control, search } = useAdminBookings();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Bookings</h1>
      <form
        onSubmit={search}
        noValidate
        className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] lg:items-end"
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
        <Button
          type="submit"
          size="none"
          className="h-12 rounded-xl px-6 sm:col-span-2 lg:col-span-1"
        >
          Search
        </Button>
      </form>
      <div className="panel p-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : error ? (
          <FormError>{error}</FormError>
        ) : (
          <DataTable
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
                  className="link-body text-sm"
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
