"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { newSettlementFields } from "@/features/admin/schemas/specs";
import { useAdminSettlements } from "@/features/admin";
import { newSettlementBody, SETTLEMENT_STATUSES } from "@/features/admin/utils/settlements";
import { Button } from "@/components/common/Button";
import { Select } from "@/components/form";
import { GOCABXI_API } from "@/shared/endpoints";
import { formatWhen } from "@/shared/utils/format-date";

export default function Page() {
  const { rows, unread, loading, error, reload, vendors, filterKey, control, search, refresh } = useAdminSettlements();
  const [adding, setAdding] = useState(false);
  const [held, setHeld] = useState(false); // a create may have gone through: no new one until refreshed
  const [done, setDone] = useState("");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settlements"
        description="Payouts to vendors for their completed trips."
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
              New settlement
            </Button>
          )
        }
      />

      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto] sm:items-end sm:p-5">
        <Select control={control} name="vendorId" label="Vendor" placeholder={vendors.loading ? "Loading..." : "All"} disabled={vendors.loading} error={vendors.error || undefined} options={vendors.options} />
        <Select control={control} name="status" label="Status" placeholder="All" options={SETTLEMENT_STATUSES} />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
          Search
        </Button>
      </form>

      {held && <RefreshNotice message="The settlement may have been created. Refresh and check the list before creating another." refresh={refresh} onRefreshed={() => setHeld(false)} />}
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
            preferred={["reference", "vendor", "status", "period", "amount", "createdAt"]}
            empty="No settlements found."
            actions={(row) =>
              typeof row.reference === "string" ? (
                <Link className={rowActionClass} href={`/admin/settlements/${encodeURIComponent(row.reference)}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {adding && (
        <SettlementAction
          title="New settlement"
          spec={newSettlementFields}
          path={GOCABXI_API.admin.settlements}
          toBody={newSettlementBody}
          confirmLabel="Create settlement"
          summary={(body) => (
            <>
              <p className="font-semibold">This creates a payout. Please check before you confirm.</p>
              <p>Vendor: <strong>{vendors.names.get(String(body.vendorId)) ?? String(body.vendorId)}</strong></p>
              <p>Invoices issued before: <strong>{typeof body.upTo === "string" ? formatWhen(body.upTo) : "now"}</strong></p>
              {typeof body.notes === "string" && <p>Notes: {body.notes}</p>}
            </>
          )}
          onClose={() => setAdding(false)}
          onDone={() => {
            setDone("Settlement created. It is in the list as a draft.");
            setAdding(false);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => setHeld(true)}
        />
      )}
    </div>
  );
}
