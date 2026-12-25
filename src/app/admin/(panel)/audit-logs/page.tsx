"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { EmptyTable } from "@/features/admin/components/EmptyTable";

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Audit logs" description="A record of actions taken in the admin panel." />
      <EmptyTable
        name="audit logs"
        columns={["Timestamp", "User", "Role", "Action", "Module", "Record ID", "Result"]}
      />
    </div>
  );
}
