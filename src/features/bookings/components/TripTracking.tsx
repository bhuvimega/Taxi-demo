"use client";

import { Button } from "@/components/common/Button";
import LiveLocation from "@/features/tracking/components/LiveLocation";
import { TRACKED } from "@/features/tracking/utils/live";
import { useTripTracking } from "../hooks/use-bookings";

const TITLES: Record<string, string> = {
  en_route: "Your driver is on the way",
  arrived: "Your driver has arrived",
  started: "Trip in progress",
};

/** Shown only while the booking's trip is on the road. A failure here leaves the rest of the page as it is. */
export function TripTracking({ reference, tripStatus }: { reference: string; tripStatus: string }) {
  const q = useTripTracking(reference);
  // The tracking answer can be newer than the booking.
  const status = q.data?.tripStatus || tripStatus;
  if (!TRACKED.includes(status)) return null;

  return (
    <section className="panel space-y-3 p-5 max-md:shadow-sm" aria-label="Live tracking">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-text">Live tracking</p>
        <h2 className="font-semibold">{TITLES[status]}</h2>
      </div>
      {q.isPending ? (
        <p className="text-sm text-muted-foreground">Loading the location...</p>
      ) : (
        <>
          {q.data && <LiveLocation sighting={q.data.sighting} tripStatus={status} />}
          {q.isError && (
            <div role="alert" className="space-y-2 text-sm">
              <p className="text-muted-foreground">{q.data ? "Could not refresh the location." : "We couldn’t load the location."}</p>
              <Button size="none" className="h-11 rounded-xl px-5" disabled={q.isFetching} onClick={() => void q.refetch()}>
                Try again
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
