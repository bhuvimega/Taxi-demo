"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { isUnsure } from "@/features/admin/components/SettlementAction";
import { useAdminCoupons } from "@/features/admin";
import { COUPON_STATUSES } from "@/features/admin/utils/coupons";
import { Button } from "@/components/common/Button";
import { Select, TextInput } from "@/components/form";
import { isApiError } from "@/shared/api/api-error";
import type { Row } from "@/features/admin/utils/rows";

export default function Page() {
  const { rows, unread, loading, error, reload, filterKey, control, search, fields, create, creating, refresh } = useAdminCoupons();
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState("");
  const [held, setHeld] = useState(false); // a create may have gone through: no new one until refreshed
  /** Not while saving: a second form could send the same coupon again. */
  const close = () => {
    if (!creating) setAdding(false);
  };

  /** After a server error or no answer the form is closed, so nothing offers to send it again. A refusal keeps it open. */
  const submit = (payload: Row) =>
    create(payload).catch((e: unknown) => {
      if (isApiError(e) && isUnsure(e)) {
        setHeld(true);
        setAdding(false);
      }
      throw e;
    });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coupons"
        description="Discount codes customers can use when they book."
        actions={
          !held && (
            <Button
              size="none"
              className="h-11 rounded-xl px-5"
              onClick={() => {
                setDone("");
                setAdding(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add new
            </Button>
          )
        }
      />

      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto] sm:items-end sm:p-5">
        <Select control={control} name="status" label="Status" placeholder="All" options={COUPON_STATUSES} />
        <TextInput control={control} name="q" label="Search" type="search" placeholder="Code or name" />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
          Search
        </Button>
      </form>

      {held && (
        <RefreshNotice
          message="The coupon may have been created. Open the Coupons list and check for it before creating another (set Status to All, clear the search and press Search)."
          label="Refresh list"
          refresh={refresh}
          onRefreshed={() => setHeld(false)}
        />
      )}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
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
            key={filterKey}
            rows={rows}
            preferred={["code", "name", "discount", "status", "validity", "uses", "visible"]}
            empty="No coupons found."
            actions={(row) =>
              typeof row.id === "string" ? (
                <Link className={rowActionClass} href={`/admin/coupons/${encodeURIComponent(row.id)}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {adding && (
        <AdminModal title="Add coupon" onClose={close}>
          {/* 44px tick boxes in the multi-selects. */}
          <div className="[&_fieldset_label]:min-h-11">
            <EntityForm
              spec={fields}
              submitLabel="Create"
              onSubmit={submit}
              onDone={() => {
                setDone("Coupon created.");
                setAdding(false);
              }}
              onCancel={close}
            />
          </div>
        </AdminModal>
      )}
    </div>
  );
}
