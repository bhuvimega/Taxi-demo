"use client";

import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { errorMessage } from "@/shared/api/api-error";
import { useTripList } from "../hooks/use-trip-list";
import { TRIP_FILTERS, type TripFilter } from "../types/booking.types";
import { formatWhen, isCompleted, rupees, statusText, type LiveBooking } from "../utils/read-booking";
import { rupeesExact } from "@/shared/utils/format-currency";
import { humanize } from "@/shared/utils/format-text";
import { Button, ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";

const LABELS: Record<TripFilter, string> = { upcoming: "Upcoming", completed: "Completed", cancelled: "Cancelled" };

export default function TripList() {
  const { tab, setTab, query: q, trips } = useTripList();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">My Trips</h1>
      <div role="tablist" className="flex gap-2 max-md:grid max-md:grid-cols-3">
        {TRIP_FILTERS.map((key) => (
          <Button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} variant={tab === key ? "solid" : "light"} className={`h-10 max-md:h-11 max-md:px-1 ${tab === key ? "" : "bg-muted text-foreground hover:bg-border"}`}>
            {LABELS[key]}
          </Button>
        ))}
      </div>

      {q.isPending ? (
        <>
          <LoadingState className="max-md:hidden" />
          <TripRowsSkeleton />
        </>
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
  // Only from what the list already sent: no extra request per card.
  const final = isCompleted(t.status) ? t.finalTotal : null;
  return (
    <li className="panel p-4 max-md:shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 max-md:flex-col max-md:items-stretch">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold max-md:text-xs max-md:text-muted-foreground">{t.reference ?? "-"}</p>
          <p className="font-semibold max-md:break-words max-md:text-base max-md:font-bold">{[t.from, t.to].filter(Boolean).join(" → ") || (t.serviceType && humanize(t.serviceType)) || "Trip"}</p>
          <p className="text-sm text-muted-foreground">{formatWhen(t.pickupAt)}{t.vehicle ? ` · ${t.vehicle}` : ""}</p>
        </div>
        <div className="text-right max-md:flex max-md:items-center max-md:justify-between max-md:gap-3">
          <Chip tone="soft">{statusText(t.status)}</Chip>
          <p className="mt-1 font-bold max-md:mt-0 max-md:shrink-0 max-md:text-lg max-md:font-extrabold">
            {final === null ? (
              rupees(t.total)
            ) : (
              <>
                <span className="text-xs font-medium text-muted-foreground">Final fare</span>{" "}
                {rupeesExact(final)}
              </>
            )}
          </p>
        </div>
      </div>
      {t.reference && (
        <div className="mt-3 flex flex-wrap gap-3">
          <ButtonLink href={`/customer/live-trips/${encodeURIComponent(t.reference)}`} variant="light" className="h-11 bg-muted text-foreground hover:bg-border max-md:flex-1">View details</ButtonLink>
          {t.status === "pending_payment" && <ButtonLink href={`/pay/${encodeURIComponent(t.reference)}`} className="h-11 max-md:flex-1">Pay now</ButtonLink>}
        </div>
      )}
    </li>
  );
}

/** Phones: grey cards shaped like the trip cards, shown while they load. */
export function TripRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="space-y-3 md:hidden" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="panel animate-pulse space-y-3 p-4 shadow-sm">
          <div className="h-3 w-24 rounded bg-border" />
          <div className="h-5 w-3/4 rounded bg-border" />
          <div className="h-3 w-1/2 rounded bg-border" />
          <div className="flex justify-between">
            <div className="h-6 w-28 rounded-full bg-border" />
            <div className="h-6 w-16 rounded bg-border" />
          </div>
          <div className="h-11 rounded-full bg-border" />
        </li>
      ))}
    </ul>
  );
}
