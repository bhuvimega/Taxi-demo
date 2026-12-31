// features/vendor/utils/vehicle.ts: the vendor's vehicles as the table, the details page and the form need them.
import { pretty, type Row } from "@/features/admin/utils/rows";
import { withVehicleType } from "@/features/admin/utils/vehicle";
import { ApiError } from "@/shared/api/api-error";
import { toLocalISO } from "@/shared/utils/format-date";
import { get, str } from "@/shared/utils/pick";

const DATES = ["insuranceExpiry", "permitExpiry", "fitnessExpiry", "pucExpiry"];

/** "TN 01 AB 1234": state, district, series and number. */
const REGISTRATION = /^[A-Z]{2} \d{2} [A-Z]{1,3} \d{4}$/i;

/** "2027-01-31T00:00:00.000Z" -> "2027-01-31" */
export const day = (v: unknown) => str(v)?.slice(0, 10) ?? "";

/** One table row per vehicle. */
export function vehicleRows(vehicles: Row[], types: Row[]): Row[] {
  return vehicles.map((v) => ({
    id: v.id,
    registrationNumber: v.registrationNumber,
    makeAndModel: [v.make, v.model].filter(Boolean).join(" "),
    category: withVehicleType(v, types).vehicleType,
    fuel: str(v.fuelType) ? pretty(String(v.fuelType)) : undefined,
    seats: v.seatingCapacity,
    status: v.status,
    nearestExpiry: DATES.map((key) => day(v[key])).filter(Boolean).sort()[0] ?? "",
  }));
}

/** A vehicle record as the edit form's row. */
export function vehicleRow(record: Row): Row {
  return {
    ...record,
    vehicleCategoryId: record.vehicleCategoryId ?? get(record, "vehicleCategory.id"),
    ...Object.fromEntries(DATES.map((key) => [key, day(record[key])])),
  };
}

/** A vehicle record as the details page shows it. The status and its reason are shown above it. */
export function vehicleView(record: Row, types: Row[]): Row {
  const hidden = ["id", "vendorId", "vendor", "vehicleCategoryId", "status", "statusReason"];
  const named: Row = withVehicleType(record, types);
  if (str(named.fuelType)) named.fuelType = pretty(String(named.fuelType));
  return Object.fromEntries(Object.entries(named).filter(([key]) => !hidden.includes(key)));
}

/**
 * Form values -> request body. A new vehicle sends every filled box. Editing (`before` = the form as it opened)
 * sends only what changed. Empty boxes are never sent.
 */
export function vehicleBody(values: Row, before?: Row): Row {
  const body: Row = Object.fromEntries(
    Object.entries(values).filter(([key, v]) => v !== undefined && (!before || String(v) !== String(before[key]))),
  );
  const registration = str(body.registrationNumber);
  if (registration && !REGISTRATION.test(registration))
    throw new ApiError(400, "Enter the registration number like TN 01 AB 1234.");
  const seats = body.seatingCapacity;
  if (seats !== undefined && !(Number.isInteger(seats) && Number(seats) > 0))
    throw new ApiError(400, "Enter the number of seats.");
  // A vehicle already on the books may have an old date; a new one may not.
  if (!before && DATES.some((key) => body[key] && String(body[key]) < toLocalISO(new Date(), false)))
    throw new ApiError(400, "Expiry dates cannot be in the past.");
  return body;
}
