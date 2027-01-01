"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminTickets } from "@/features/admin";
import { newTicketBody, newTicketFields, PRIORITIES, TEAMS, TICKET_STATUSES, ticketNumber } from "@/features/admin/utils/support";
import { Button, ButtonLink } from "@/components/common/Button";
import { Checkbox, Select, TextInput } from "@/components/form";
import { GOCABXI_API } from "@/shared/endpoints";

export default function Page() {
  const router = useRouter();
  const { rows, unread, loading, error, reload, categories, counts, summaryError, filterKey, control, search, refresh } = useAdminTickets();
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState("");
  const [held, setHeld] = useState(false); // a create may have gone through: no new one until refreshed

  return (
    <div className="space-y-5">
      <PageHeader
        title="Support"
        description="Customer support tickets."
        actions={
          !held && (
            <Button
              size="none"
              className="h-11 rounded-xl px-5"
              disabled={categories.length === 0}
              onClick={() => {
                setDone("");
                setAdding(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              New ticket
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:flex">
        <ButtonLink href="/admin/support/categories" variant="light" size="none" className="h-11 rounded-xl bg-muted px-5 text-foreground hover:bg-border">
          Categories
        </ButtonLink>
        <ButtonLink href="/admin/support/sla" variant="light" size="none" className="h-11 rounded-xl bg-muted px-5 text-foreground hover:bg-border">
          SLA times
        </ButtonLink>
        <ButtonLink href="/admin/support/enquiries" variant="light" size="none" className="h-11 rounded-xl bg-muted px-5 text-foreground hover:bg-border">
          Enquiries
        </ButtonLink>
      </div>

      {summaryError ? (
        <p role="alert" className="text-sm text-muted-foreground">The summary could not be loaded. {summaryError}</p>
      ) : (
        counts.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Summary">
            {counts.map((c) => (
              <li key={c.label} className="panel px-3 py-2 text-sm">
                <span className="text-muted-foreground">{c.label}</span> <strong>{c.count}</strong>
              </li>
            ))}
          </ul>
        )
      )}

      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-2 sm:items-end sm:p-5 lg:grid-cols-4">
        <Select control={control} name="status" label="Status" placeholder="All" options={TICKET_STATUSES} />
        <Select control={control} name="priority" label="Priority" placeholder="All" options={PRIORITIES} />
        <Select control={control} name="category" label="Category" placeholder="All" options={categories} />
        <Select control={control} name="team" label="Team" placeholder="All" options={TEAMS} />
        <TextInput control={control} name="q" label="Search" type="search" className="sm:col-span-2 lg:col-span-1" />
        <div className="flex flex-wrap gap-x-5 [&_label]:min-h-11 [&_label]:items-center sm:col-span-2">
          <Checkbox control={control} name="breached" label="Breached only" />
          <Checkbox control={control} name="escalated" label="Escalated only" />
        </div>
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:col-span-2 lg:col-span-1">
          Search
        </Button>
      </form>

      {held && (
        <RefreshNotice
          message="The ticket may have been created. Refresh the list and check for it before creating another (set the filters to All, clear the search and press Search)."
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
            preferred={["number", "subject", "customer", "category", "priority", "status", "assigned", "marks", "updatedAt"]}
            max={9}
            wrap={["subject", "customer", "category", "assigned", "marks"]}
            empty="No tickets found."
            actions={(row) =>
              row.number ? (
                <Link className={rowActionClass} href={`/admin/support/${encodeURIComponent(String(row.number))}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {adding && (
        <SettlementAction
          title="New ticket"
          spec={newTicketFields(categories.filter((c) => c.active))}
          path={GOCABXI_API.admin.tickets}
          toBody={newTicketBody}
          summary={(body) => (
            <>
              <p>Create this ticket?</p>
              <p className="font-semibold">{String(body.subject)}</p>
              <p>
                {categories.find((c) => c.value === body.category)?.label} · {body.bookingReference ? `Booking ${body.bookingReference}` : `Customer ${body.customerMobile}`}
              </p>
              <p className="whitespace-pre-wrap">{String(body.description)}</p>
            </>
          )}
          confirmLabel="Create ticket"
          onClose={() => setAdding(false)}
          onDone={(data) => {
            setAdding(false);
            const number = ticketNumber(data);
            if (number) return router.push(`/admin/support/${encodeURIComponent(number)}`);
            setDone("Ticket created. Find it in the list.");
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => setHeld(true)}
        />
      )}
    </div>
  );
}
