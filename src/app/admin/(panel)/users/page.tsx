"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { EmptyTable } from "@/features/admin/components/EmptyTable";

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Users" description="Staff accounts for the admin panel." />
      <EmptyTable
        name="users"
        columns={["User ID", "Full Name", "Email", "Mobile", "Role", "Department", "Status", "Last Login", "Created"]}
      />
    </div>
  );
}
