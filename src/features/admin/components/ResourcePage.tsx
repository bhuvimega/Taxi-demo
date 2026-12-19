"use client";

import { Plus } from "lucide-react";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { useAdminResource } from "../hooks/use-admin-pages";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { Button } from "@/components/common/Button";

type Props = {
  title: string;
  path: string; // list + create path, e.g. "admin/cities"
  spec: FieldSpec[];
  preferred: string[];
  idField?: string; // "id" for most, "key" for service types
  canCreate?: boolean;
  note?: string;
};

/** One list page with Add and Edit, for any admin resource that has a form spec. */
export function ResourcePage({
  title,
  path,
  spec,
  preferred,
  idField = "id",
  canCreate = true,
  note,
}: Props) {
  const {
    rows,
    loading,
    error,
    reload,
    editing,
    add,
    edit,
    cancel,
    done,
    submit,
  } = useAdminResource(path, idField);

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={note}
        actions={
          canCreate && (
            <Button size="none" className="h-11 rounded-xl px-5" onClick={add}>
              <Plus className="size-4" aria-hidden="true" />
              Add new
            </Button>
          )
        }
      />

      {editing !== null && (
        <AdminModal
          title={editing === "new" ? `Add to ${title.toLowerCase()}` : "Edit"}
          onClose={cancel}
        >
          <EntityForm
            key={editing === "new" ? "new" : String(editing[idField])}
            spec={spec}
            row={editing === "new" ? null : editing}
            submitLabel={editing === "new" ? "Create" : "Save changes"}
            onSubmit={submit}
            onDone={done}
            onCancel={cancel}
          />
        </AdminModal>
      )}

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            preferred={preferred}
            actions={(row) => (
              <button className={rowActionClass} onClick={() => edit(row)}>
                Edit
              </button>
            )}
          />
        )}
      </div>
    </div>
  );
}
