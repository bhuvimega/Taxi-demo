// features/admin/utils/vendor.ts: the vendor form is flat; the API wants the address, billing address and bank details as objects.
import { ApiError } from "@/shared/api/api-error";
import { isObj, str } from "@/shared/utils/pick";
import type { FieldSpec } from "../schemas/form";
import type { Row } from "./rows";

/** API object -> its form boxes, each as box name: API name. */
const GROUPS: Record<string, Record<string, string>> = {
  address: { line1: "line1", line2: "line2", city: "city", state: "state", pincode: "pincode" },
  billingAddress: { billingLine1: "line1", billingLine2: "line2", billingCity: "city", billingState: "state", billingPincode: "pincode" },
  bank: { accountHolderName: "accountHolderName", accountNumber: "accountNumber", ifsc: "ifsc", bankName: "bankName", branch: "branch", settlementPreference: "settlementPreference", upiId: "upiId" },
};
const BOXES = new Set(Object.values(GROUPS).flatMap((group) => Object.keys(group)));

const asRow = (v: unknown): Row => (isObj(v) ? v : {});

/** The ids of a vendor's cities or vehicle types, whether the API sends ids or whole objects. */
function idsOf(record: Row, ids: string, list: string, idKey: string) {
  const value = record[ids] ?? record[list];
  return Array.isArray(value) ? value.map((v) => String(isObj(v) ? (v[idKey] ?? v.id) : v)) : [];
}

/** A vendor record as the edit form's row. The account number is left empty: the API may send it masked. */
export function vendorRow(data: unknown): Row {
  const record = asRow(data);
  const row: Row = { ...record };
  for (const [key, group] of Object.entries(GROUPS)) {
    const value = asRow(record[key]);
    for (const [box, name] of Object.entries(group)) row[box] = value[name];
  }
  delete row.accountNumber;
  row.cityIds = idsOf(record, "cityIds", "cities", "cityId");
  row.vehicleCategoryIds = idsOf(record, "vehicleCategoryIds", "vehicleCategories", "vehicleCategoryId");
  return row;
}

/** The details page's label for each list of ids or codes. */
const NAMED: Record<string, string> = { cityIds: "cities", vehicleCategoryIds: "vehicleTypes", serviceTypes: "serviceTypes" };

/** A vendor record as the details page shows it: city and vehicle type names instead of their ids, service types as words. */
export function vendorView(data: unknown, fields: FieldSpec[]): Row {
  return Object.fromEntries(
    Object.entries(asRow(data)).map(([key, value]) => {
      const label = NAMED[key];
      if (!label) return [key, value];
      const options = fields.find((f) => f.name === key)?.options ?? [];
      return [label, Array.isArray(value) ? value.map((id) => options.find((o) => o.value === String(id))?.label ?? String(id)) : value];
    }),
  );
}

/**
 * Form values -> request body. A new vendor sends every filled box. Editing (`before` = the form as it opened)
 * sends only what changed, so an empty box for a value the API did not return cannot wipe it.
 */
export function vendorBody(values: Row, before?: Row, record?: unknown): Row {
  const changed = (box: string) => {
    const v = values[box];
    if (v === undefined) return false;
    if (before) return String(v) !== String(before[box]);
    return !(Array.isArray(v) && v.length === 0);
  };
  const body: Row = Object.fromEntries(Object.entries(values).filter(([box]) => !BOXES.has(box) && changed(box)));

  // The API takes each object whole, so one changed box sends all of that object's boxes.
  for (const [key, group] of Object.entries(GROUPS)) {
    if (!Object.keys(group).some(changed)) continue;
    const object: Row = Object.fromEntries(Object.entries(group).map(([box, name]) => [name, values[box]]));
    if (key !== "bank") object.country = str(asRow(asRow(record)[key]).country) || undefined;
    else if (!object.accountHolderName || !object.accountNumber || !object.ifsc)
      throw new ApiError(400, "For bank details, enter the account holder name, account number and IFSC.");
    body[key] = object;
  }
  return body;
}
