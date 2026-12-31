"use client";

import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { pretty } from "@/features/admin/utils/rows";
import { useDriverTrips } from "../hooks/use-driver-trips";
import type { TripGroup } from "../utils/trip";

const GROUPS: { key: TripGroup; label: string; empty: string }[] = [
  { key: "upcoming", label: "Upcoming", empty: "No upcoming trips." },
  { key: "completed", label: "Completed", empty: "No completed trips." },
];

type Props = { group: TripGroup; onGroup: (group: TripGroup) => void; onOpen: (reference: string) => void };

export default function DriverTrips({ group, onGroup, onOpen }: Props) {
  const v = useDriverTrips();
  const shown = v.trips?.filter((t) => t.group === group) ?? [];

  return (
    <>
      <div role="tablist" aria-label="Trips" className="grid grid-cols-2 gap-2">
        {GROUPS.map(({ key, label }) => (
          <Button key={key} role="tab" aria-selected={group === key} onClick={() => onGroup(key)} variant={group === key ? "solid" : "light"} size="none" className={`h-11 rounded-xl px-5 ${group === key ? "" : "bg-muted text-foreground hover:bg-border"}`}>
            {label}
          </Button>
        ))}
      </div>

      {v.error && <AdminError message={v.error} onRetry={v.reload} />}

      {v.loading ? (
        <AdminLoading />
      ) : !v.hasData ? null : !v.trips ? (
        <AdminError message="The list of trips could not be read." onRetry={v.reload} />
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {v.trips.length === 0 ? "No trips yet." : GROUPS.find((g) => g.key === group)?.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map((trip, i) => (
            <li key={trip.reference || i}>
              <button type="button" disabled={!trip.reference} onClick={() => onOpen(trip.reference)} className="focus-ring block w-full min-w-0 rounded-xl border bg-card p-4 text-left text-sm shadow-xs max-md:active:scale-[0.99]">
                <span className="flex flex-wrap items-start justify-between gap-2">
                  <span className="min-w-0 break-words text-base font-semibold">{trip.reference || "Trip"}</span>
                  {trip.status && <Chip tone={statusTone(trip.status)}>{pretty(trip.status)}</Chip>}
                </span>
                <span className="mt-2 block break-words font-medium [overflow-wrap:anywhere]">
                  {[trip.pickup, trip.drop].filter(Boolean).join(" → ") || "Route not sent by the API"}
                </span>
                <span className="mt-1 block text-muted-foreground">{trip.when === "-" ? "Pickup time not sent by the API" : trip.when}</span>
                {trip.firstName && <span className="mt-1 block break-words text-muted-foreground">Customer: {trip.firstName}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
