// features/vendor/utils/driver.ts: the vendor's drivers as the table, the details page and the form need them.
import { extractRows, pretty, type Row } from "@/features/admin/utils/rows";
import { ApiError } from "@/shared/api/api-error";
import { toLocalISO } from "@/shared/utils/format-date";
import { get, isObj, pick, str } from "@/shared/utils/pick";
import { GOV_ID_TYPES } from "../schemas/driver-specs";
import { day } from "./vehicle";

const DATES = ["dateOfBirth", "licenseIssueDate", "licenseExpiry"];
const MOBILE = /^\+91\d{10}$/;
/** How many days before a licence ends the vendor is warned. */
const WARN_DAYS = 45;

/** The last 4 characters of a sensitive number (the API may already send it masked). */
export const lastFour = (v: unknown) => str(v)?.slice(-4) ?? "";

/** "Licence expired", "Licence expires soon" or "". */
export function licenceWarning(expiry: unknown) {
  const date = day(expiry);
  if (!date) return "";
  if (date < toLocalISO(new Date(), false)) return "Licence expired";
  return date <= toLocalISO(Date.now() + WARN_DAYS * 86_400_000, false) ? "Expires soon" : "";
}

export type LinkedVehicle = { id: string; label: string };

const LINKS = ["vehicles", "linkedVehicles", "vehicleLinks", "vehicleIds"];

/** Whether the API's driver record says which vehicles are linked (an empty list counts). */
export const sendsLinks = (driver: unknown) => Array.isArray(pick(driver, LINKS));

/** The vehicles linked to a driver: the API may send vehicles, links that hold a vehicle, or just ids. */
export function linkedVehicles(driver: unknown, vehicles: Row[]): LinkedVehicle[] {
  const list = pick(driver, LINKS);
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    const id = String(isObj(item) ? (get(item, "vehicle.id") ?? item.vehicleId ?? item.id) : item);
    const label = str(pick(item, ["vehicle.registrationNumber", "registrationNumber"])) ?? str(vehicles.find((v) => String(v.id) === id)?.registrationNumber);
    return { id, label: label ?? "Vehicle" };
  });
}

/** One table row per driver. The licence and ID numbers are left out. */
export function driverRows(data: unknown, vehicles: Row[]): Row[] {
  return extractRows(data).map((d) => ({
    id: d.id,
    fullName: d.fullName,
    mobile: d.mobile,
    licenseCategory: d.licenseCategory,
    licenseExpiry: day(d.licenseExpiry),
    status: d.status,
    vehicles: linkedVehicles(d, vehicles).map((v) => v.label).join(", "),
    warning: licenceWarning(d.licenseExpiry),
  }));
}

/** A driver record as the edit form's row. The two numbers are left empty, so they are only sent when retyped. */
export function driverRow(record: Row): Row {
  const row: Row = {
    ...record,
    cityId: record.cityId ?? get(record, "city.id"),
    ...Object.fromEntries(DATES.map((key) => [key, day(record[key])])),
  };
  delete row.licenseNumber;
  delete row.govIdNumber;
  return row;
}

/** A driver record as the details page shows it: the city's name, and only the end of the sensitive numbers. */
export function driverView(record: Row, cities: { value: string; label: string }[]): Row {
  // The status, its reason and the linked vehicles have their own places on the page.
  const hidden = ["id", "userId", "vendorId", "vendor", "cityId", "status", "statusReason", "vehicles", "linkedVehicles", "vehicleLinks", "vehicleIds"];
  const view: Row = Object.fromEntries(Object.entries(record).filter(([key]) => !hidden.includes(key)));
  for (const key of ["licenseNumber", "govIdNumber"]) if (str(view[key])) view[key] = `•••• ${lastFour(view[key])}`;
  if (str(view.gender)) view.gender = pretty(String(view.gender));
  const idType = GOV_ID_TYPES.find((t) => t.value === view.govIdType);
  if (idType) view.govIdType = idType.label;
  const city = str(get(record, "city.name")) ?? cities.find((c) => c.value === String(record.cityId))?.label;
  if (city) view.city = city;
  return view;
}

/**
 * Form values -> request body. A new driver sends every filled box. Editing (`before` = the form as it opened)
 * sends only what changed. Empty boxes are never sent.
 */
export function driverBody(values: Row, before?: Row): Row {
  const body: Row = Object.fromEntries(
    Object.entries(values).filter(([key, v]) => v !== undefined && (!before || String(v) !== String(before[key]))),
  );
  for (const key of ["mobile", "emergencyContactMobile"])
    if (str(body[key]) && !MOBILE.test(String(body[key])))
      throw new ApiError(400, "Enter mobile numbers as +91 followed by 10 digits.");
  if (str(body.licenseExpiry) && String(body.licenseExpiry) < toLocalISO(new Date(), false))
    throw new ApiError(400, "The licence expiry cannot be in the past.");
  const adult = new Date();
  adult.setFullYear(adult.getFullYear() - 18);
  if (str(body.dateOfBirth) && String(body.dateOfBirth) > toLocalISO(adult, false))
    throw new ApiError(400, "The driver must be at least 18 years old.");
  return body;
}
