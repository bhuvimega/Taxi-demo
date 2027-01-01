"use client";

import Link from "next/link";
import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { pretty } from "@/features/admin/utils/rows";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { formatWhen } from "@/shared/utils/format-date";
import { hasNoSignal, type readLiveTrips } from "../utils/live";
import LiveLocation from "./LiveLocation";

type Props = {
  query: UseQueryResult<ReturnType<typeof readLiveTrips>>;
  /** The admin page also shows the vendor, links to the trip and can show only the trips with no signal. */
  admin?: boolean;
};

const EMPTY = "rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground";

/** The trips that are on the road now, for the vendor and the admin. */
export default function LiveTripsBoard({ query, admin = false }: Props) {
  const [onlyNoSignal, setOnlyNoSignal] = useState(false);
  const { data, error, isPending, isFetching } = query;
  const refused = isApiError(error) && error.status === 403;
  const trips = data?.trips ?? [];
  const noSignal = trips.filter(hasNoSignal);
  const shown = onlyNoSignal ? noSignal : trips;
  const reload = () => void query.refetch();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live trips"
        actions={
          !refused && (
            <Button size="none" className="h-11 rounded-xl px-5" disabled={isFetching} onClick={reload}>
              Refresh
            </Button>
          )
        }
      />

      {isPending ? (
        <AdminLoading />
      ) : refused ? (
        <p role="alert" className={EMPTY}>You don’t have permission to see live trips.</p>
      ) : !data ? (
        <AdminError message={errorMessage(error)} onRetry={reload} />
      ) : (
        <>
          {error && <p role="alert" className="rounded-xl bg-highlight px-3 py-2 text-sm font-semibold text-on-brand">Could not refresh. Showing what was loaded before.</p>}

          <ul className="flex flex-wrap gap-2" aria-label="Summary">
            <li className="panel px-3 py-2 text-sm">
              <span className="text-muted-foreground">Total</span> <strong>{data.total}</strong>
            </li>
            <li className="panel px-3 py-2 text-sm">
              <span className="text-muted-foreground">No signal</span> <strong>{noSignal.length}</strong>
            </li>
          </ul>
          {data.total > trips.length && <p className="text-sm text-muted-foreground">Showing {trips.length} of {data.total} trips. “No signal” is counted from these.</p>}

          {admin && (
            <div role="group" aria-label="Filter" className="grid grid-cols-2 gap-2 sm:flex">
              {[false, true].map((only) => (
                <Button key={String(only)} aria-pressed={onlyNoSignal === only} onClick={() => setOnlyNoSignal(only)} variant={onlyNoSignal === only ? "solid" : "light"} size="none" className={`h-11 rounded-xl px-5 ${onlyNoSignal === only ? "" : "bg-muted text-foreground hover:bg-border"}`}>
                  {only ? "No signal only" : "All trips"}
                </Button>
              ))}
            </div>
          )}

          {trips.length === 0 ? (
            <p className={EMPTY}>No trips are on the road now.</p>
          ) : shown.length === 0 ? (
            <p className={EMPTY}>Every trip has a signal.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((t) => (
                <li key={t.reference} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-sm shadow-xs [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    {admin ? (
                      <Link href={`/admin/trips/${encodeURIComponent(t.reference)}`} className="link-body inline-flex min-h-11 items-center text-base font-semibold underline">
                        {t.reference}
                      </Link>
                    ) : (
                      <p className="text-base font-semibold">{t.reference}</p>
                    )}
                    {t.tripStatus && <Chip tone={statusTone(t.tripStatus)}>{pretty(t.tripStatus)}</Chip>}
                  </div>
                  {t.problem && (
                    <p>
                      <Chip tone="danger">Problem reported</Chip>
                    </p>
                  )}
                  <div className="flex-1 space-y-1">
                    {t.route && <p className="font-medium">{t.route}</p>}
                    {t.pickupAt && <p className="text-muted-foreground">Pickup {formatWhen(t.pickupAt)}</p>}
                    {admin && t.vendorName && <p>Vendor: {t.vendorName}</p>}
                    {t.driverName && <p>Driver: {t.driverName}</p>}
                    {t.driverMobile && (
                      <p>
                        <a href={`tel:${t.driverMobile}`} className="link-body inline-flex min-h-11 items-center underline">
                          {t.driverMobile}
                        </a>
                      </p>
                    )}
                    {t.registrationNumber && <p>Vehicle: {t.registrationNumber}</p>}
                  </div>
                  <div className="border-t pt-3">
                    <LiveLocation sighting={t.sighting} tripStatus={t.tripStatus} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
