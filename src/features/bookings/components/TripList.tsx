"use client";

import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { errorMessage } from "@/shared/api/api-error";
import { useTripList } from "../hooks/use-trip-list";
import { TRIP_FILTERS, type TripFilter } from "../types/booking.types";
import { formatWhen, rupees, statusText, type LiveBooking } from "../utils/read-booking";
import { humanize } from "@/shared/utils/format-text";
import { Button, ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";

const LABELS: Record<TripFilter, string> = { upcoming: "Upcoming", completed: "Completed", cancelled: "Cancelled" };

export default function TripList() {
  const { tab, setTab, query: q, trips } = useTripList();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">My Trips</h1>
      <div role="tablist" className="flex gap-2">
        {TRIP_FILTERS.map((key) => (
          <Button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} variant={tab === key ? "solid" : "light"} className={tab === key ? "h-10" : "h-10 bg-muted text-foreground hover:bg-border"}>
            {LABELS[key]}
          </Button>
        ))}
      </div>

      {q.isPending ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : trips.length === 0 ? (
        <EmptyState title={`No ${tab} trips`} action={{ href: "/#booking", label: "Book a cab" }} />
      ) : (
        <ul className="space-y-3">
          {trips.map((t, i) => (
            <TripRow key={t.reference ?? i} trip={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** One trip as a list card. Also used for "Next trip" on the account Overview. */
export function TripRow({ trip: t }: { trip: LiveBooking }) {
  return (
    <li className="panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold">{t.reference ?? "-"}</p>
          <p className="font-semibold">{[t.from, t.to].filter(Boolean).join(" → ") || (t.serviceType && humanize(t.serviceType)) || "Trip"}</p>
          <p className="text-sm text-muted-foreground">{formatWhen(t.pickupAt)}{t.vehicle ? ` · ${t.vehicle}` : ""}</p>
        </div>
        <div className="text-right">
          <Chip tone="soft">{statusText(t.status)}</Chip>
          <p className="mt-1 font-bold">{rupees(t.total)}</p>
        </div>
      </div>
      {t.reference && (
        <div className="mt-3 flex flex-wrap gap-3">
          <ButtonLink href={`/customer/live-trips/${encodeURIComponent(t.reference)}`} variant="light" className="h-11 bg-muted text-foreground hover:bg-border">View details</ButtonLink>
          {t.status === "pending_payment" && <ButtonLink href={`/pay/${encodeURIComponent(t.reference)}`} className="h-11">Pay now</ButtonLink>}
        </div>
      )}
    </li>
  );
}
