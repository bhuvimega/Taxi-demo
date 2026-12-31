// features/admin/utils/trip.ts: admin trips as table rows, what a trip's record may show and whether it has an open exception.
// The API docs do not describe the trip answers, so every field name below is NOT CONFIRMED.
import { get, isObj, pick, str } from "@/shared/utils/pick";
import type { Row } from "./rows";

/** NOT CONFIRMED: likely names, read from the trip itself or from its booking. */
const REFERENCE = ["bookingReference", "booking.reference", "reference"];
const STATUS = ["status", "tripStatus"];
const PICKUP = ["pickup.address", "pickupAddress", "pickup.name", "booking.pickup.address", "booking.pickupAddress"];
const DROP = ["drop.address", "dropAddress", "drop.name", "booking.drop.address", "booking.dropAddress"];
const PICKUP_AT = ["pickupAt", "pickup.at", "pickupTime", "booking.pickupAt"];
const DRIVER = ["driver.fullName", "driver.name", "driverName", "assignment.driver.fullName", "assignment.driver.name"];
const VEHICLE = ["vehicle.registrationNumber", "vehicleRegistrationNumber", "assignment.vehicle.registrationNumber"];

/** Start codes and the like are never shown. */
const SECRET = /otp|code|secret|token|password|^pin$|[a-z]Pin$/i;

/** One list record as a table row. `reference` is the booking's, which the trip's address uses. */
export function tripRow(record: Row): Row {
  const text = (paths: string[]) => str(pick(record, paths));
  return {
    reference: text(REFERENCE),
    status: text(STATUS),
    pickupAddress: text(PICKUP),
    dropAddress: text(DROP),
    driver: text(DRIVER),
    vehicle: text(VEHICLE),
    pickupAt: text(PICKUP_AT),
  };
}

/** The trip in a details answer, whether it is sent as it is or under "trip". */
export const tripRecord = (data: unknown): unknown => (isObj(get(data, "trip")) ? get(data, "trip") : data);

export const tripStatus = (data: unknown) => str(pick(tripRecord(data), STATUS)) ?? "";

/** NOT CONFIRMED: an exception flag, or an exception without a `resolvedAt`. */
export function hasOpenException(data: unknown) {
  const trip = tripRecord(data);
  if (get(trip, "openException") === true || get(trip, "hasOpenException") === true) return true;
  return [get(trip, "openException"), get(trip, "exception"), get(trip, "exceptions")]
    .flat()
    .some((e) => isObj(e) && !e.resolvedAt);
}

/** A copy without any secret field, at any depth. */
export function withoutSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutSecrets);
  if (!isObj(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !SECRET.test(key))
      .map(([key, v]) => [key, withoutSecrets(v)]),
  );
}
