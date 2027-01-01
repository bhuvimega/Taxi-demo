// features/driver/utils/trip.ts: one trip as the list and the details screen show it.
// The API docs do not describe the trip answers, so every field name below is NOT CONFIRMED.
import { formatWhen } from "@/shared/utils/format-date";
import { get, isObj, num, pick, str, type Json } from "@/shared/utils/pick";
import { pretty } from "@/features/admin/utils/rows";

/** NOT CONFIRMED: likely names, read from the trip itself or from its booking. */
const REFERENCE = ["reference", "bookingReference", "booking.reference"];
const STATUS = ["status", "tripStatus", "booking.status"];
const PICKUP_AT = ["pickupAt", "pickup.at", "pickupTime", "booking.pickupAt"];
const PICKUP = ["pickup.address", "pickupAddress", "pickup.name", "booking.pickup.address", "booking.pickupAddress"];
const DROP = ["drop.address", "dropAddress", "drop.name", "booking.drop.address", "booking.dropAddress"];
const PEOPLE = ["customer", "passenger", "contact", "booking.customer", "booking.passenger", "booking.contact"];
const FIRST_NAME = [...PEOPLE.map((p) => `${p}.firstName`), "customerFirstName"];
const NAME = [...PEOPLE.flatMap((p) => [`${p}.fullName`, `${p}.name`]), "customerName", "passengerName"];
const PHONE = [...PEOPLE.flatMap((p) => [`${p}.mobile`, `${p}.phone`]), "customerMobile", "passengerMobile"];
const PASSENGERS = ["passengers", "passengerCount", "numberOfPassengers", "booking.passengers", "booking.passengerCount"];
const REGISTRATION = ["vehicle.registrationNumber", "assignment.vehicle.registrationNumber", "booking.vehicle.registrationNumber"];
const CATEGORY = ["vehicle.category.name", "vehicleCategory.name", "vehicleCategoryName", "booking.vehicleCategory.name"];
const NOTES = ["specialNotes"];
/** The API's event types (a problem is "exception:<type>"); any other is shown as its own words. */
const EVENT_LABELS: Record<string, string> = {
  assigned: "Driver assigned",
  confirmed: "Trip accepted",
  en_route: "On the way",
  arrived: "Arrived at pickup",
  started: "Trip started",
  completed: "Trip completed",
  exception_resolved: "Problem resolved",
  cancelled: "Trip cancelled",
};
/** NOT CONFIRMED: statuses that put a trip under "Completed". A cancelled trip is over too. Any other is "Upcoming". */
const OVER = ["completed", "trip_completed", "invoice_generated", "settled", "cancelled"];

/** The next step for each status: the trip's own names and the booking's. A status not listed has no step. */
export const NEXT_STEP: Record<string, { action: "confirm" | "en-route" | "arrived" | "start" | "complete"; label: string; done: string }> = Object.fromEntries(
  (
    [
      [["assigned", "driver_assigned"], "confirm", "Accept the trip", "Trip accepted."],
      [["confirmed"], "en-route", "On the way", "Marked as on the way."],
      [["en_route"], "arrived", "I have arrived", "Marked as arrived."],
      [["arrived", "driver_reached"], "start", "Start trip", "Trip started."],
      [["started", "trip_started"], "complete", "Complete trip", "Trip completed."],
    ] as const
  ).flatMap(([statuses, action, label, done]) => statuses.map((s) => [s, { action, label, done }])),
);

/** Where directions go: "latitude,longitude" when both are valid numbers, otherwise the address. Never shown. */
function destination(record: Json, place: "pickup" | "drop", address: string[]) {
  const [latitude, longitude] = ["latitude", "longitude"].map((k) => num(pick(record, [`${place}.${k}`, `booking.${place}.${k}`])));
  if (latitude !== null && longitude !== null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return `${latitude},${longitude}`;
  return str(pick(record, address)) ?? "";
}

/** The start code (and anything like it) is never shown to the driver. */
const SECRET = /otp|code|^pin$|[a-z]Pin$|secret|token|password/i;
/** Ids, map coordinates and image addresses mean nothing to a reader. */
const TECHNICAL = /^(id|uuid|vendor|driver|vehicleCategory|lat|lng|lon|latitude|longitude|coordinates|coords|geo|geometry)$|(Id|Ids|Lat|Lng|Latitude|Longitude)$|([Ii]mage|[Pp]hoto|[Tt]humbnail)/;

export type TripGroup = "upcoming" | "completed";

export type Trip = {
  reference: string;
  status: string;
  group: TripGroup;
  /** Pickup time in ms, or 0 when the API does not send one. */
  pickupAt: number;
  when: string;
  pickup: string;
  drop: string;
  pickupTo: string;
  dropTo: string;
  firstName: string;
  contactName: string;
  contactPhone: string;
  passengers: string;
  vehicle: string;
  notes: string;
  /** What has happened, oldest first: a label and a time only. */
  history: { label: string; at: string }[];
  /** Whatever is not shown above. */
  rest: Json;
};

/** Without secrets and technical fields. A group with nothing left in it is left out too. */
function clean(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(clean);
  if (!isObj(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !SECRET.test(key) && !TECHNICAL.test(key))
      .map(([key, v]) => [key, clean(v)] as const)
      // Nothing is listed as "-".
      .filter(([, v]) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0) && (!isObj(v) || Object.keys(v).length > 0)),
  );
}

/** A copy without the field at this path. */
function without(value: Json, [key, ...path]: string[]): Json {
  const out = { ...value };
  const inside = out[key];
  if (path.length === 0) delete out[key];
  else if (isObj(inside)) out[key] = without(inside, path);
  return out;
}

export function readTrip(data: unknown): Trip {
  const record: Json = isObj(data) ? (isObj(data.trip) ? data.trip : data) : {};
  let rest = record;
  /** The first of these names with a plain value; what is shown is not repeated under "More details". */
  const read = (paths: string[]) => {
    const path = paths.find((p) => ["string", "number"].includes(typeof get(record, p)) && get(record, p) !== "");
    if (!path) return "";
    rest = without(rest, path.split("."));
    return String(get(record, path));
  };

  const status = read(STATUS);
  const at = str(pick(record, PICKUP_AT));
  read(PICKUP_AT);
  const first = read(FIRST_NAME);
  const name = read(NAME);
  rest = without(rest, ["events"]); // shown as the history

  return {
    reference: read(REFERENCE),
    status,
    group: OVER.includes(status) ? "completed" : "upcoming",
    pickupAt: Date.parse(at ?? "") || 0,
    when: formatWhen(at),
    pickup: read(PICKUP),
    drop: read(DROP),
    pickupTo: destination(record, "pickup", PICKUP),
    dropTo: destination(record, "drop", DROP),
    firstName: first || name.trim().split(/\s+/)[0],
    contactName: name || first,
    contactPhone: read(PHONE),
    passengers: read(PASSENGERS),
    vehicle: [read(REGISTRATION), read(CATEGORY)].filter(Boolean).join(" · "),
    notes: read(NOTES),
    history: historyOf(record.events),
    rest: clean(rest) as Json,
  };
}

/** The events as a history. Notes, who did it, ids and places are left out. */
function historyOf(events: unknown): Trip["history"] {
  if (!Array.isArray(events)) return [];
  const time = (e: unknown) => Date.parse(str(get(e, "at")) ?? "") || 0;
  return [...events]
    .sort((a, b) => time(a) - time(b))
    .flatMap((e) => {
      const type = str(get(e, "type"));
      if (!type) return [];
      const [kind, problem] = type.split(":");
      const label = kind === "exception" && problem ? `Problem reported: ${pretty(problem)}` : (EVENT_LABELS[type] ?? pretty(type));
      return [{ label, at: time(e) ? formatWhen(str(get(e, "at"))) : "" }];
    });
}

/** The list answer as trips, newest pickup first; null when it is not a list we recognise. */
export function readTrips(data: unknown): Trip[] | null {
  const list = Array.isArray(data) ? data : isObj(data) ? ["trips", "items", "data", "results", "rows"].map((k) => data[k]).find(Array.isArray) : undefined;
  return list ? list.filter(isObj).map(readTrip).sort((a, b) => b.pickupAt - a.pickupAt) : null;
}
