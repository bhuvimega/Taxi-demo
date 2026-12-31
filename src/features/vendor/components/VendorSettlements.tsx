"use client";

import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { useVendorSettlements } from "../hooks/use-vendor-earnings";
import RecordList from "./RecordList";

export default function VendorSettlements() {
  const v = useVendorSettlements();

  return (
    <div className="space-y-5">
      <PageHeader title="Settlements" />

      {v.loading ? (
        <AdminLoading />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : (
        <RecordList rows={v.rows} rest={v.rest} empty="No settlements yet." href={(reference) => `/vendor/settlements/${encodeURIComponent(reference)}`} />
      )}
    </div>
  );
}
