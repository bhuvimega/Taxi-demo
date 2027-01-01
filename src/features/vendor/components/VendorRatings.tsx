"use client";

import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Select } from "@/components/form";
import { useVendorRatings } from "../hooks/use-vendor-ratings";
import RecordList from "./RecordList";

export default function VendorRatings() {
  const v = useVendorRatings();

  return (
    <div className="space-y-5">
      <PageHeader title="Ratings" />

      {v.drivers.length > 0 && (
        <div className="panel p-4 sm:max-w-sm">
          <Select control={v.control} name="driverId" label="Driver" placeholder="All drivers" options={v.drivers} />
        </div>
      )}

      {v.loading ? (
        <AdminLoading />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : v.unread ? (
        <AdminError message="The list could not be read." onRetry={v.reload} />
      ) : (
        <RecordList rows={v.rows} rest={{}} empty="No ratings yet." />
      )}
    </div>
  );
}
