// features/vendor/utils/offer.ts: one booking offer as the list and the details page show it.
// The API docs do not show the offer answer. The list sends offerId, offerStatus, respondBy, booking and assignment;
// the fields inside "assignment" are not known yet. Only what the API sends is shown.
import { pretty, type Row } from "@/features/admin/utils/rows";
import { rupees } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { cell } from "@/shared/utils/format-value";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";

/** Read from the offer itself, never from its booking. NOT CONFIRMED against a real answer. */
const OFFERED_AT = ["offeredAt", "createdAt"];
const DEADLINE = ["expiresAt", "respondBy", "responseDeadline"];
/** Who is going. NOT CONFIRMED against a real answer. */
const DRIVER = ["assignment.driver", "booking.assignment.driver", "driver", "booking.driver"];
const DRIVER_ID = ["assignment.driverId", "booking.assignment.driverId", "driverId", "booking.driverId"];
const VEHICLE = ["assignment.vehicle", "booking.assignment.vehicle", "vehicle", "booking.vehicle"];
const VEHICLE_ID = ["assignment.vehicleId", "booking.assignment.vehicleId", "vehicleId", "booking.vehicleId"];
/** Booking statuses from which the vendor can no longer change or release, and those that mean someone is going. */
const STARTED = ["trip_started", "trip_completed", "invoice_generated", "settled", "cancelled"];
const ASSIGNED = ["driver_assigned", "driver_reached", ...STARTED.filter((s) => s !== "cancelled")];

const text = (v: unknown) => cell(v);
const words = (v: unknown) => pretty(String(v));
const when = (v: unknown) => formatWhen(typeof v === "string" ? v : null);
const money = (v: unknown) => rupees(num(v));

/** Label, the names it may come under, and how it is written. */
const FIELDS: [string, string[], (v: unknown) => string][] = [
  ["Pickup time", ["pickupAt", "pickup.at", "pickupTime", "startAt"], when],
  ["Pickup", ["pickup.address", "pickupAddress", "pickupLocation", "pickup.name"], text],
  ["Drop", ["drop.address", "dropAddress", "dropLocation", "drop.name"], text],
  ["Service type", ["serviceType", "service.type", "tripType"], words],
  ["Vehicle category", ["vehicleCategory.name", "vehicleCategoryName"], text],
  ["Passengers", ["passengers", "passengerCount", "numberOfPassengers"], text],
  ["Fare", ["fareTotal", "fare.total", "totalAmount", "total", "fare"], money],
];

/** Ids, map coordinates, image addresses and the vehicle category's own settings (its name has a line of its own). */
const TECHNICAL = /^(id|uuid|vendor|vehicleCategory|lat|lng|lon|latitude|longitude|coordinates|coords|geo|geometry)$|(Id|Ids|Lat|Lng|Latitude|Longitude)$|([Ii]mage|[Pp]hoto|[Tt]humbnail)/;

/** Technical fields mean nothing to a reader. A group with nothing left in it is left out too. */
function withoutTechnical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutTechnical);
  if (!isObj(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !TECHNICAL.test(key))
      .map(([key, v]) => [key, withoutTechnical(v)] as const)
      .filter(([, v]) => !isObj(v) || Object.keys(v).length > 0),
  );
}

export type Offer = {
  id: string;
  status: string;
  reference: string;
  /** Time in ms the offer was made, or 0 when the API does not send one. */
  offeredAt: number;
  lines: { label: string; value: string }[];
  /** Time in ms by which the vendor must answer, or null when the API does not send one. */
  deadline: number | null;
  /** Whatever the lines above do not show. */
  rest: Row;
  assignment: { assigned: boolean; driverId: string; driverName: string; vehicleId: string; registration: string };
  /** The trip has started (or is over), as far as the booking's status says. */
  started: boolean;
};

export function readOffer(data: unknown): Offer {
  const offer: Row = isObj(data) ? data : {};
  // The booking's own values may be nested under "booking"; the offer's values win.
  const booking: Row = isObj(offer.booking) ? offer.booking : {};
  const record: Row = { ...booking, ...offer };
  delete record.booking;
  if (booking.status && offer.status) record.bookingStatus = booking.status;

  const used = new Set<string>(["status", "offerStatus"]);
  /** The first of these names with a value. A field is "shown" when nothing else is left inside it. */
  const find = (paths: string[], from: Row = record) => {
    for (const path of paths) {
      const value = get(from, path);
      if (value === undefined || value === null || value === "" || (path === "fare" && isObj(value))) continue;
      const [top] = path.split(".");
      const inside = record[top];
      if (!isObj(inside) || Object.keys(inside).filter((k) => k !== "id").length === 1) used.add(top);
      return value;
    }
    return undefined;
  };

  const reference = str(find(["reference", "bookingReference"])) ?? "";
  const lines = FIELDS.flatMap(([label, paths, write]) => {
    const value = find(paths);
    return value === undefined ? [] : [{ label, value: write(value) }];
  });
  const offeredAt = str(find(OFFERED_AT, offer));
  if (offeredAt) lines.push({ label: "Offered", value: when(offeredAt) });
  const respondBy = str(find(DEADLINE, offer));
  const deadline = respondBy ? Date.parse(respondBy) : NaN;
  if (respondBy) lines.push({ label: "Respond by", value: when(respondBy) });

  const driver = pick(offer, DRIVER);
  const vehicle = pick(offer, VEHICLE);
  const driverName = str(pick(driver, ["fullName", "name"])) ?? "";
  const registration = str(pick(vehicle, ["registrationNumber"])) ?? "";
  const driverId = String(pick(offer, DRIVER_ID) ?? get(driver, "id") ?? "");
  const vehicleId = String(pick(offer, VEHICLE_ID) ?? get(vehicle, "id") ?? "");
  const bookingStatus = str(pick(offer, ["booking.status", "bookingStatus"])) ?? "";
  // What the Assignment section shows is not repeated under "More details".
  if (driverName) used.add("driver").add("assignment");
  if (registration) used.add("vehicle").add("assignment");

  // Any assignment object means someone is going, whatever its fields are called; an empty one is not listed.
  if (!offer.assignment) used.add("assignment");

  return {
    assignment: { assigned: isObj(offer.assignment) || Boolean(driverName || registration || driverId || vehicleId) || ASSIGNED.includes(bookingStatus), driverId, driverName, vehicleId, registration },
    started: STARTED.includes(bookingStatus),
    id: String(pick(offer, ["offerId", "id"]) ?? ""),
    status: str(pick(offer, ["offerStatus", "status"])) ?? "",
    reference,
    offeredAt: Date.parse(offeredAt ?? "") || 0,
    lines,
    deadline: Number.isFinite(deadline) ? deadline : null,
    rest: withoutTechnical(Object.fromEntries(Object.entries(record).filter(([key]) => !used.has(key)))) as Row,
  };
}

/** Open for an answer: still "offered" and the deadline (if any) has not passed. */
export const isOpen = (offer: Offer, now: number) => offer.status === "offered" && (offer.deadline === null || offer.deadline > now);

/** 4_000_000 ms -> "1 h 06 min", 249_000 -> "4 min 09 s" */
export function timeLeft(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)} h ${two(Math.floor(seconds / 60) % 60)} min`;
  return `${Math.floor(seconds / 60)} min ${two(seconds % 60)} s`;
}
