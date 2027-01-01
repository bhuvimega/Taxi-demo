"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { useAdminResource } from "../hooks/use-admin-pages";
import { cell, pickColumns, type Row } from "../utils/rows";
import { get } from "@/shared/utils/pick";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { isApiError } from "@/shared/api/api-error";
import { Button } from "@/components/common/Button";
import type { QueryParams } from "@/shared/types/api.types";

type Props = {
  title: string;
  path: string; // list + create path, e.g. "admin/cities"
  spec: FieldSpec[];
  preferred: string[];
  idField?: string; // "id" for most, "key" for service types
  canCreate?: boolean;
  note?: string;
  searchable?: boolean; // a search box over the loaded rows
  query?: QueryParams; // filters sent to the API with the list
  filters?: ReactNode; // the controls for `query`, shown above the list
  emptyText?: string; // shown when the list has no rows
  toRow?: (record: Row) => Row; // for the table and the edit form, when they differ from the API's record
  toBody?: (values: Row, editing: Row | null) => Row; // form values -> request body
  editSpec?: FieldSpec[]; // the Edit form, when it has other fields than Add
  listKey?: string; // the name the list may be wrapped in, e.g. "categories"
  unsureMessage?: string; // shown after a create that may have gone through; no new one until the list is refreshed
  back?: ReactNode;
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
  searchable = true,
  query: params,
  filters,
  emptyText,
  toRow,
  toBody,
  editSpec,
  listKey,
  unsureMessage,
  back,
}: Props) {
  const {
    rows: loaded,
    data,
    saving,
    refresh,
    loading,
    error,
    reload,
    editing,
    add,
    edit,
    cancel,
    done,
    submit,
  } = useAdminResource(path, idField, params, toRow, toBody, spec);
  const [query, setQuery] = useState("");
  const [held, setHeld] = useState(false);
  const wrapped = listKey ? get(data, listKey) : undefined;
  const rows = Array.isArray(wrapped) ? (wrapped as Row[]) : loaded;
  // Only for a page that names its list: an answer with no list in it is reported, not shown as empty.
  const unread = Boolean(listKey) && data !== null && ![data, wrapped, ...["items", "data", "results", "rows"].map((k) => get(data, k))].some(Array.isArray);
  const form = editing !== "new" && editSpec ? editSpec : spec;

  /** After a server error or no answer on a create the form is closed, so nothing offers to send it again. */
  const send = (payload: Row) =>
    submit(payload).catch((e: unknown) => {
      if (unsureMessage && editing === "new" && isApiError(e) && isUnsure(e)) {
        setHeld(true);
        cancel();
      }
      throw e;
    });
  /** Not while saving a create: a second form could send it again. */
  const close = () => {
    if (!(unsureMessage && saving)) cancel();
  };

  // Search works on the rows already loaded, across the columns the table shows.
  const words = (v: unknown) => cell(v).toLowerCase().replace(/_/g, " ");
  const q = query.trim().toLowerCase();
  const columns = pickColumns(rows, preferred);
  const found = q ? rows.filter((row) => columns.some((c) => words(get(row, c)).includes(q))) : rows;

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={note}
        back={back}
        actions={
          canCreate &&
          !held && (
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
          onClose={close}
        >
          <EntityForm
            key={editing === "new" ? "new" : String(editing[idField])}
            spec={form}
            row={editing === "new" ? null : editing}
            submitLabel={editing === "new" ? "Create" : "Save changes"}
            onSubmit={send}
            onDone={done}
            onCancel={close}
          />
        </AdminModal>
      )}

      {held && unsureMessage && <RefreshNotice message={unsureMessage} label="Refresh list" refresh={refresh} onRefreshed={() => setHeld(false)} />}

      {filters}

      {searchable && !loading && !error && rows.length > 0 && (
        <div>
          <label htmlFor="resource-search" className="field-label">
            Search
          </label>
          <div className="field-control">
            <input
              id="resource-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}`}
            />
          </div>
        </div>
      )}

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <AdminError message="The list could not be read." onRetry={reload} />
        ) : (
          <DataTable
            key={`${q}|${JSON.stringify(params)}`}
            rows={found}
            preferred={preferred}
            empty={q && rows.length > 0 ? `No results for "${query.trim()}".` : emptyText}
            actions={(row) =>
              row[idField] === undefined ? null : (
                <button className={rowActionClass} onClick={() => edit(row)}>
                  Edit
                </button>
              )
            }
          />
        )}
      </div>
    </div>
  );
}
