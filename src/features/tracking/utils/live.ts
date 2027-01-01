// features/tracking/utils/live.ts: where a trip's car is, as the customer, vendor and admin endpoints send it.
// The field names are from the backend source (the live server may differ). Positions are never logged or saved.
import { ApiError } from "@/shared/api/api-error";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";

/** A trip is tracked only while its trip status is one of these. */
export const TRACKED = ["en_route", "arrived", "started"];
/** While the driver waits at the pickup a parked car may send nothing, so an old update is not a lost signal. */
const MOVING = ["en_route", "started"];
/** The most points the admin endpoint sends. */
export const MAX_PATH = 5000;

export type Sighting = {
  /** null = nothing received yet. `at` in ms, or null when not sent; `map` is "" without usable coordinates. */
  location: { at: number | null; map: string } | null;
  stale: boolean;
  eta: { to: "pickup" | "drop"; minutes: number } | null;
};

/** 422: not asked again straight away, and what was read before stays on screen. */
const unreadable = (what: string) => new ApiError(422, `${what} could not be read.`);

/** A number, or text holding one; anything else (also "") is left out. */
const value = (v: unknown) => (v === "" ? null : num(v));

function mapUrl(location: unknown) {
  const latitude = value(get(location, "latitude"));
  const longitude = value(get(location, "longitude"));
  if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return "";
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

function readSighting(data: unknown): Sighting {
  const location = get(data, "location");
  const to = get(data, "eta.to");
  const minutes = value(get(data, "eta.minutes"));
  return {
    location: isObj(location) ? { at: Date.parse(str(location.at) ?? "") || null, map: mapUrl(location) } : null,
    stale: get(data, "stale") === true,
    eta: (to === "pickup" || to === "drop") && minutes !== null && minutes >= 0 ? { to, minutes: Math.round(minutes) } : null,
  };
}

/** An answer with a `location` (which may be null). */
const hasSighting = (data: unknown) => isObj(data) && "location" in data && (data.location === null || isObj(data.location));

export const isSignalLost = (sighting: Sighting, tripStatus: string) => sighting.stale && MOVING.includes(tripStatus);

/** "No signal": nothing received yet, or an old location while the car should be moving. */
export const hasNoSignal = (trip: { tripStatus: string; sighting: Sighting }) => !trip.sighting.location || isSignalLost(trip.sighting, trip.tripStatus);

/** GET /bookings/{reference}/tracking. */
export function readTracking(data: unknown) {
  if (!hasSighting(data)) throw unreadable("The location");
  return { tripStatus: str(get(data, "tripStatus")) ?? "", sighting: readSighting(data) };
}

/** GET /admin/bookings/{reference}/tracking. */
export function readTripRoute(data: unknown) {
  const path = get(data, "path");
  if (!hasSighting(data) || !Array.isArray(path)) throw unreadable("The tracking");
  return { ...readTracking(data), gpsKm: value(get(data, "gpsKm")), reportedKm: value(get(data, "reportedKm")), points: path.length };
}

export type LiveTrip = {
  reference: string;
  tripStatus: string;
  pickupAt: string | null;
  route: string;
  driverName: string;
  driverMobile: string;
  registrationNumber: string;
  /** Only the admin page shows it. NOT CONFIRMED: the shape of `vendor`. */
  vendorName: string;
  problem: boolean;
  sighting: Sighting;
};

/** GET /vendor/tracking/live and /admin/tracking/live. The API's `noSignal` is not used: it is counted here. */
export function readLiveTrips(data: unknown) {
  const list = get(data, "trips");
  if (!Array.isArray(list) || !list.every((t) => hasSighting(t) && str(get(t, "reference")))) throw unreadable("The live trips");
  const trips: LiveTrip[] = list.map((t) => {
    const text = (path: string) => str(get(t, path)) ?? "";
    return {
      reference: text("reference"),
      tripStatus: text("tripStatus"),
      pickupAt: str(get(t, "pickupAt")),
      route: [text("pickup"), text("drop")].filter(Boolean).join(" → "),
      driverName: text("driver.name"),
      driverMobile: text("driver.mobile"),
      registrationNumber: text("registrationNumber"),
      vendorName: str(pick(t, ["vendor.name", "vendor.displayName", "vendor.businessName", "vendor.legalName"])) ?? text("vendor"),
      problem: get(t, "hasOpenException") === true,
      sighting: readSighting(t),
    };
  });
  return { total: num(get(data, "total")) ?? trips.length, trips };
}

/** "just now", "12 min ago", "2 hr 5 min ago". */
export function timeAgo(at: number, now: number) {
  const minutes = Math.floor((now - at) / 60_000);
  return minutes < 1 ? "just now" : `${duration(minutes)} ago`;
}

/** 15 -> "15 min", 130 -> "2 hr 10 min". */
export function duration(minutes: number) {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours && `${hours} hr`, (rest || !hours) && `${rest} min`].filter(Boolean).join(" ");
}
