"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminSla } from "@/features/admin";
import { slaBody, slaFields } from "@/features/admin/utils/support";
import type { Row } from "@/features/admin/utils/rows";
import { GOCABXI_API } from "@/shared/endpoints";

export default function Page() {
  const { rows, unread, loading, error, reload, refresh } = useAdminSla();
  const [editing, setEditing] = useState<Row | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");

  return (
    <div className="space-y-5">
      <PageHeader
        title="SLA times"
        description="How long each priority allows for the first reply and for solving the ticket, in minutes."
        back={
          <Link href="/admin/support" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All tickets
          </Link>
        }
      />

      {held && <RefreshNotice message="The change may have been saved. Refresh and check the times before trying again." refresh={refresh} onRefreshed={() => setHeld(false)} />}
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
          <AdminError message="The SLA times could not be read." onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            preferred={["priority", "responseMinutes", "resolutionMinutes"]}
            empty="No SLA times found."
            actions={(row) =>
              held ? null : (
                <button
                  className={rowActionClass}
                  onClick={() => {
                    setDone("");
                    setEditing(row);
                  }}
                >
                  Edit
                </button>
              )
            }
          />
        )}
      </div>

      {editing && (
        <SettlementAction
          title={`SLA: ${String(editing.priority)}`}
          spec={slaFields}
          row={editing}
          method="PUT"
          path={GOCABXI_API.admin.supportSlaPriority(String(editing.id))}
          toBody={slaBody}
          summary={(body) => (
            <>
              <p>Save the times for {String(editing.priority)} priority?</p>
              <p className="font-semibold">First reply: {String(body.responseMinutes)} minutes</p>
              <p className="font-semibold">Resolution: {String(body.resolutionMinutes)} minutes</p>
            </>
          )}
          confirmLabel="Confirm save"
          onClose={() => setEditing(null)}
          onDone={() => {
            setDone("Saved.");
            setEditing(null);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => {
            setHeld(true);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
