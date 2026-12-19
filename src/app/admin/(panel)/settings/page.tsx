"use client";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { settingsFields } from "@/features/admin/schemas/specs";
import { useAdminSettings } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";

export default function Page() {
  const { row, loading, error, reload, saved, save, onSaved } = useAdminSettings();

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Business-wide options for the booking service." />
      <div className="panel p-4 sm:p-6">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : (
          <EntityForm
            spec={settingsFields}
            row={row}
            submitLabel="Save settings"
            onSubmit={save}
            onDone={onSaved}
          />
        )}
        {saved && (
          <p
            role="status"
            className="mt-3 rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text"
          >
            Saved.
          </p>
        )}
      </div>
    </div>
  );
}
