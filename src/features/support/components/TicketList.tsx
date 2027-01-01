"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { releaseHeld, useTickets } from "../hooks/use-support";
import { statusTone, ticketStatus } from "../utils/read-ticket";
import { Button, ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { errorMessage } from "@/shared/api/api-error";
import { formatWhen } from "@/shared/utils/format-date";

/** The customer's support tickets, with a filter made of the statuses they have. */
export default function TicketList() {
  const q = useTickets();
  const [status, setStatus] = useState("");
  const tickets = q.data ?? [];
  const statuses = [...new Set(tickets.flatMap((t) => (t.status ? [t.status] : [])))];
  const shown = status ? tickets.filter((t) => t.status === status) : tickets;

  // The customer has now seen what is there, so another try may be offered.
  const seen = q.isFetchedAfterMount && !q.isFetching && !q.isError;
  useEffect(() => {
    if (seen) releaseHeld();
  }, [seen]);

  return (
    <section className="space-y-3" aria-labelledby="tickets-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tickets-heading" className="text-lg font-bold">Your tickets</h2>
        <ButtonLink href="/customer/support/new" size="none" className="h-11 rounded-full px-6 text-sm max-md:w-full">
          Raise a ticket
        </ButtonLink>
      </div>

      {q.isPending ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : tickets.length === 0 ? (
        <EmptyState title="No tickets yet" text="Raise a ticket and our team will reply here." />
      ) : (
        <>
          <div role="group" aria-label="Status" className="flex flex-wrap gap-2">
            {["", ...statuses].map((s) => (
              <Button key={s || "all"} size="none" variant={status === s ? "solid" : "light"} aria-pressed={status === s} className={`h-11 rounded-full px-4 text-sm ${status === s ? "" : "bg-muted text-foreground hover:bg-border"}`} onClick={() => setStatus(s)}>
                {s ? ticketStatus(s) : "All"}
              </Button>
            ))}
          </div>
          <ul className="space-y-3">
            {shown.map((t, i) => {
              const body = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words font-mono text-xs text-muted-foreground">{t.number ?? "-"}</p>
                    <Chip tone={statusTone(t.status)} className="shrink-0">{ticketStatus(t.status)}</Chip>
                  </div>
                  <p className="break-words font-semibold [overflow-wrap:anywhere]">{t.subject ?? "-"}</p>
                  <p className="text-sm text-muted-foreground">Updated {formatWhen(t.updatedAt)}</p>
                </>
              );
              return (
                <li key={t.number ?? i}>
                  {t.number ? (
                    <Link href={`/customer/support/${encodeURIComponent(t.number)}`} className="panel block space-y-1 p-4 transition-colors hover:border-brand max-md:shadow-sm">
                      {body}
                    </Link>
                  ) : (
                    <div className="panel space-y-1 p-4 max-md:shadow-sm">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
