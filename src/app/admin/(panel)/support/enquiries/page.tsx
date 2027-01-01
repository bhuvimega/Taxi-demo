"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass, statusTone } from "@/features/admin/components/DataTable";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminEnquiries } from "@/features/admin";
import { enquiryBody, enquiryFields, ENQUIRY_STATUSES, type Enquiry } from "@/features/admin/utils/support";
import { pretty } from "@/features/admin/utils/rows";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { Select, TextInput } from "@/components/form";
import { GOCABXI_API } from "@/shared/endpoints";
import { formatWhen } from "@/shared/utils/format-date";

export default function Page() {
  const { enquiries, rows, total, pageSize, unread, loading, error, reload, types, page, setPage, control, search, refresh } = useAdminEnquiries();
  const [openId, setOpenId] = useState("");
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");
  const open = enquiries.find((e) => e.id === openId);
  const readable = !loading && !error && !unread;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Enquiries"
        description="Messages sent from the contact form on the website."
        back={
          <Link href="/admin/support" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All tickets
          </Link>
        }
      />

      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-2 sm:items-end sm:p-5 lg:grid-cols-4">
        <Select control={control} name="type" label="Type" placeholder="All" options={types} />
        <Select control={control} name="status" label="Status" placeholder="All" options={ENQUIRY_STATUSES} />
        <TextInput control={control} name="q" label="Search" type="search" />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6">
          Search
        </Button>
      </form>

      {held && <RefreshNotice message="The change may have been saved. Refresh and check the enquiry before changing anything else." label="Refresh list" refresh={refresh} onRefreshed={() => setHeld(false)} />}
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
          <AdminError message="The enquiries could not be read." onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            preferred={["reference", "type", "name", "subject", "status", "date"]}
            max={6}
            wrap={["type", "name", "subject", "date"]}
            pageSize={0}
            empty="No enquiries found."
            actions={(row) => (
              <button
                className={rowActionClass}
                onClick={() => {
                  setDone("");
                  setOpenId(String(row.id));
                }}
              >
                Open
              </button>
            )}
          />
        )}
      </div>

      {/* One page of the API at a time. */}
      {readable && (page > 1 || total > pageSize) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} enquiries
          </p>
          <div className="flex w-full gap-3 sm:w-auto">
            <Button size="none" className="h-11 flex-1 rounded-xl px-5 sm:flex-none" disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button size="none" className="h-11 flex-1 rounded-xl px-5 sm:flex-none" disabled={page * pageSize >= total} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {open && !editing && (
        <AdminModal title={open.reference || "Enquiry"} onClose={() => setOpenId("")}>
          <div className="space-y-4 text-sm [overflow-wrap:anywhere]">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {[
                ["Reference", open.reference],
                ["Type", open.type],
                ["Name", open.fullName],
                ["Mobile", open.mobile],
                ["Email", open.email],
                ["Booking reference", open.bookingReference],
                ["Subject", open.subject],
                ["Received", formatWhen(open.createdAt)],
                ["Updated", formatWhen(open.updatedAt)],
                ["Resolved", formatWhen(open.resolvedAt)],
                ["ID", open.id],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd>{value || "-"}</dd>
                </div>
              ))}
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Status</dt>
                <dd>{open.status ? <Chip tone={statusTone(open.status)}>{pretty(open.status)}</Chip> : "-"}</dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-medium text-muted-foreground">Message</h3>
              <p className="mt-1 whitespace-pre-wrap">{open.message || "-"}</p>
            </div>
            {open.hasAttachment && <p className="font-semibold">Has an attachment</p>}
            <div>
              <h3 className="text-xs font-medium text-muted-foreground">Internal notes</h3>
              <p className="mt-1 whitespace-pre-wrap">{open.notes || "-"}</p>
            </div>

            {held ? (
              <p role="status" className="text-muted-foreground">Close this and refresh the list before changing anything else.</p>
            ) : (
              <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={() => setEditing(open)}>
                Change status or notes
              </Button>
            )}
          </div>
        </AdminModal>
      )}

      {editing && (
        <SettlementAction
          title={`Update ${editing.reference || "enquiry"}`}
          spec={enquiryFields}
          row={{ status: editing.status, notes: editing.notes }}
          method="PATCH"
          path={GOCABXI_API.admin.enquiry(editing.id)}
          toBody={enquiryBody}
          summary={(body) => (
            <>
              <p>Save these changes to {editing.reference || "this enquiry"}?</p>
              <p className="font-semibold">Status: {pretty(String(body.status))}</p>
              <p className="whitespace-pre-wrap">Internal notes: {String(body.notes) || "none"}</p>
            </>
          )}
          confirmLabel="Confirm save"
          onClose={() => setEditing(null)}
          onDone={() => {
            setDone("Saved.");
            setEditing(null);
            setOpenId("");
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => {
            setHeld(true);
            setEditing(null);
            setOpenId("");
          }}
        />
      )}
    </div>
  );
}
