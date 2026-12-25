"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { EmptyTable } from "@/features/admin/components/EmptyTable";

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Drivers" description="Drivers and their availability." />
      <EmptyTable
        name="drivers"
        columns={["Driver ID", "Name", "Mobile", "Vendor", "Licence Expiry", "Status", "Availability", "Wallet Balance", "Total Trips", "Rating"]}
      />
    </div>
  );
}
