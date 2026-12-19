"use client";
import { DataTable } from "@/features/admin/components/DataTable";
import { useAdminQuery } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";

export default function Page() {
  const roles = useAdminQuery("roles");
  const perms = useAdminQuery("permissions");
  return (
    <div className="space-y-5">
      <PageHeader title="Roles and permissions" description="Read only. Roles are managed in the API." />
      <section className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card" aria-labelledby="roles">
        <h2 id="roles" className="mb-3 font-semibold xl:px-4 xl:pt-4">Roles</h2>
        {roles.loading ? <AdminLoading rows={3} /> : roles.error ? <AdminError message={roles.error} onRetry={roles.reload} /> : <DataTable rows={roles.rows} preferred={["key", "name", "description"]} />}
      </section>
      <section className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card" aria-labelledby="permissions">
        <h2 id="permissions" className="mb-3 font-semibold xl:px-4 xl:pt-4">Permissions</h2>
        {perms.loading ? <AdminLoading rows={3} /> : perms.error ? <AdminError message={perms.error} onRetry={perms.reload} /> : <DataTable rows={perms.rows} preferred={["key", "name", "description"]} />}
      </section>
    </div>
  );
}
