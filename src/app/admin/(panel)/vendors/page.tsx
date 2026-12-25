"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { EmptyTable } from "@/features/admin/components/EmptyTable";

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Vendors" description="Businesses that provide cabs and drivers." />
      <EmptyTable
        name="vendors"
        columns={["Vendor ID", "Business Name", "Contact Person", "Mobile", "Operating Cities", "Drivers", "Vehicles", "Status", "Registered"]}
      />
    </div>
  );
}
