"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { EmptyTable } from "@/features/admin/components/EmptyTable";

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Customers" description="People who book rides." />
      <EmptyTable
        name="customers"
        columns={["Customer ID", "Full Name", "Mobile", "Email", "Status", "Registered", "Total Bookings", "Total Spend", "Last Booking"]}
      />
    </div>
  );
}
