"use client";

import EmptyState from "@/components/common/EmptyState";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { useVendorProfile } from "../hooks/use-vendor-profile";

export default function VendorProfile() {
  const { loading, error, notVendor, reload, empty, shown } = useVendorProfile();

  return (
    <div className="space-y-5">
      <PageHeader title="Vendor details" />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? (
            <AdminLoading />
          ) : notVendor ? (
            <AdminError message={`This mobile number is not a vendor account. ${error} Log out to use another number.`} />
          ) : (
            <AdminError message={error} onRetry={reload} />
          )}
        </div>
      ) : empty ? (
        <EmptyState title="No vendor details" />
      ) : (
        <div className="panel min-w-0 p-4 sm:p-6">
          <RecordView data={shown} />
        </div>
      )}
    </div>
  );
}
