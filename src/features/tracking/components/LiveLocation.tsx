"use client";

import { buttonClass } from "@/components/common/Button";
import { useNow } from "@/features/trips/hooks/use-stored-bookings";
import { duration, isSignalLost, timeAgo, type Sighting } from "../utils/live";

/** How old the location is, the rough arrival time and a link to the map. Used by customer, vendor and admin. */
export default function LiveLocation({ sighting, tripStatus }: { sighting: Sighting; tripStatus: string }) {
  const now = useNow(); // moves on every 30 seconds
  const { location, stale, eta } = sighting;
  const lost = isSignalLost(sighting, tripStatus);
  const ago = location?.at ? timeAgo(location.at, now) : "";
  const line = !location
    ? "Waiting for the driver's location"
    : !ago
      ? lost
        ? "Signal lost."
        : ""
      : lost
        ? `Signal lost. Last update ${ago}`
        : stale
          ? `Last update ${ago}`
          : `Location updated ${ago}`;

  return (
    <div className="space-y-2 text-sm">
      {line && <p className={lost ? "font-semibold text-destructive" : "font-semibold"}>{line}</p>}
      {eta && !lost && <p className="text-muted-foreground">About {duration(eta.minutes)} to {eta.to}</p>}
      {location?.map && (
        <a href={location.map} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: "none", className: "h-11 w-full rounded-xl bg-muted px-5 text-foreground hover:bg-border sm:w-auto" })}>
          Open in Google Maps
        </a>
      )}
    </div>
  );
}
