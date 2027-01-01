// features/admin/utils/coupons.ts: reads admin coupons and builds the request bodies.
// The request bodies are as the API documents them. It does not describe its answers, so every field name read here is
// NOT CONFIRMED. Amounts are rupees.
import { ApiError } from "@/shared/api/api-error";
import { rupeesExact } from "@/shared/utils/format-currency";
import { formatDateLong } from "@/shared/utils/format-date";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import type { Values } from "../schemas/form";
import { dispatchView } from "./dispatch";
import { extractRows, pretty, type Row } from "./rows";

/** NOT CONFIRMED: likely names. */
const RECORD = ["coupon", "data"];
const ID = ["id", "couponId"];
const CODE = ["code", "couponCode"];
const NAME = ["name", "title"];
const STATUS = ["status", "couponStatus", "state"];
const TYPE = ["discountType", "type"];
const PERCENT = ["percent", "percentage", "discountPercent"];
const AMOUNT = ["amount", "flatAmount", "discountAmount"];
const MAX_DISCOUNT = ["maxDiscount", "maximumDiscount"];
const MIN_FARE = ["minFare", "minimumFare"];
const ELIGIBILITY = ["customerEligibility", "eligibility"];
const USAGE_LIMIT = ["usageLimit", "totalUsageLimit"];
const PER_CUSTOMER = ["perCustomerLimit", "perUserLimit"];
const STARTS = ["startsAt", "startAt", "validFrom"];
const ENDS = ["endsAt", "endAt", "validUntil", "validTo"];
const USES = ["usedCount", "usageCount", "redemptionCount", "timesUsed", "uses", "_count.redemptions"];
const DESCRIPTION = ["description"];
const STACKABLE = ["stackable", "isStackable"];
const VISIBLE = ["visible", "isVisible"];

/** The three restriction lists: the id list's name, or a list of records. */
const LISTS = {
  serviceTypeIds: { keys: ["serviceTypeIds", "serviceTypes"], one: ["serviceTypeId", "serviceType.id", "serviceType.key", "id", "key"], name: ["name", "serviceType.name"] },
  vehicleCategoryIds: { keys: ["vehicleCategoryIds", "vehicleCategories"], one: ["vehicleCategoryId", "vehicleCategory.id", "id"], name: ["name", "vehicleCategory.name"] },
  cityIds: { keys: ["cityIds", "cities"], one: ["cityId", "city.id", "id"], name: ["name", "city.name"] },
};
type ListKey = keyof typeof LISTS;

/** The status filter, as the API documents it. */
export const COUPON_STATUSES = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export type Choice = { value: string; label: string };
export type CouponChoices = Record<ListKey, Choice[]>;

/** The record itself, when the answer wraps it. */
export function couponRecord(data: unknown): Row {
  const inner = RECORD.map((k) => get(data, k)).find(isObj);
  return inner ?? (isObj(data) ? data : {});
}

/** The first of these names the record has, null included (null means "no limit"). */
const has = (record: Row, paths: string[]) => paths.find((p) => get(record, p) !== undefined);

const bool = (record: Row, paths: string[]) => {
  const v = get(record, has(record, paths) ?? "");
  return typeof v === "boolean" ? v : null;
};

/** "2027-01-31T23:59:59+05:30" -> "2027-01-31", the day in India. */
const indiaDay = (iso: string | null) =>
  iso && !Number.isNaN(Date.parse(iso)) ? new Date(Date.parse(iso) + 19_800_000).toISOString().slice(0, 10) : "";

const dayText = (record: Row, paths: string[]) => {
  const day = indiaDay(str(pick(record, paths)));
  return day ? formatDateLong(day) : "";
};

/** One restriction list as { id, name } pairs, or null when the record does not carry it. */
function listOf(record: Row, key: ListKey) {
  const { keys, one, name } = LISTS[key];
  const list = keys.map((k) => record[k]).find(Array.isArray);
  if (!list) return null;
  return list.map((item) =>
    isObj(item) ? { id: String(pick(item, one) ?? ""), name: str(pick(item, name)) } : { id: String(item), name: null },
  );
}

/** "10%" or "₹100". */
function discountText(record: Row) {
  const percent = num(pick(record, PERCENT));
  const amount = num(pick(record, AMOUNT));
  const fixed = str(pick(record, TYPE)) === "fixed" || (percent === null && amount !== null);
  return fixed ? rupeesExact(amount) : percent === null ? "-" : `${percent}%`;
}

export function couponList(data: unknown) {
  const own = get(data, "coupons");
  const records = extractRows(Array.isArray(own) ? own : data);
  const rows: Row[] = records.map((record) => {
    const from = dayText(record, STARTS);
    const to = dayText(record, ENDS);
    const uses = num(pick(record, USES));
    const limit = num(pick(record, USAGE_LIMIT));
    const visible = bool(record, VISIBLE);
    return {
      id: str(pick(record, ID)),
      code: str(pick(record, CODE)),
      name: str(pick(record, NAME)),
      discount: discountText(record),
      status: str(pick(record, STATUS)),
      validity: from && to ? `${from} to ${to}` : from ? `From ${from}` : to ? `Until ${to}` : "-",
      uses: uses === null ? "-" : limit === null ? String(uses) : `${uses} of ${limit}`,
      visible: visible === null ? "-" : visible ? "Yes" : "No",
    };
  });
  // An answer with no list in it, or neither a code nor a name on its rows, is not one the table can show.
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.code || r.name)
      : isObj(data) && !["coupons", "items", "data", "results", "rows"].some((k) => Array.isArray(data[k]));
  return { rows, unread };
}

/** A coupon as the edit form's values. A field the record does not carry stays empty and, untouched, is not sent. */
export function couponRow(data: unknown): Row {
  const record = couponRecord(data);
  const text = (paths: string[]) => String(pick(record, paths) ?? "");
  const ids = (key: ListKey) => (listOf(record, key) ?? []).map((item) => item.id).filter(Boolean);
  return {
    name: text(NAME),
    code: text(CODE),
    description: text(DESCRIPTION),
    discountType: text(TYPE),
    percent: text(PERCENT),
    amount: text(AMOUNT),
    maxDiscount: text(MAX_DISCOUNT),
    minFare: text(MIN_FARE),
    customerEligibility: text(ELIGIBILITY),
    usageLimit: text(USAGE_LIMIT),
    perCustomerLimit: text(PER_CUSTOMER),
    startsAt: indiaDay(str(pick(record, STARTS))),
    endsAt: indiaDay(str(pick(record, ENDS))),
    stackable: bool(record, STACKABLE) ?? false,
    visible: bool(record, VISIBLE) ?? false,
    serviceTypeIds: ids("serviceTypeIds"),
    vehicleCategoryIds: ids("vehicleCategoryIds"),
    cityIds: ids("cityIds"),
  };
}

/** The API takes null for these, so an emptied box on an edit clears the saved value. */
export const CLEARABLE = ["description", "maxDiscount", "usageLimit", "perCustomerLimit", "endsAt"];

/** These cannot be left empty once saved; the API has no "none" for them. */
const KEPT: Record<string, string> = {
  code: "Enter the code. A saved code cannot be left empty.",
  percent: "Enter the percent.",
  amount: "Enter the amount.",
  minFare: "Enter the minimum fare. Use 0 for none.",
  startsAt: "Choose the start date.",
};

/** A picked day as the API's date-time: a coupon starts when the day starts and ends when it ends, India time. */
const dayTime = (key: string, value: unknown) =>
  key === "startsAt" ? `${String(value)}T00:00:00+05:30` : key === "endsAt" ? `${String(value)}T23:59:59+05:30` : value;

const valueText = (v: unknown) => (v === undefined ? "" : Array.isArray(v) ? [...v].sort().join(",") : String(v));

/**
 * The request body. Create (`before` = null): empty boxes are left out.
 * Edit: only what changed is sent, and an emptied clearable box is sent as null. Routes are never changed here.
 */
export function couponBody(values: Row, before: Values | null): Row {
  const fixed = values.discountType === "fixed";
  const skipped = fixed ? ["percent", "maxDiscount"] : ["amount"];
  const needed = fixed ? "amount" : "percent";
  const switched = before !== null && values.discountType !== before.discountType;

  if ((before === null || switched) && values[needed] === undefined) throw new ApiError(400, KEPT[needed]);

  const body: Row = {};
  for (const [key, value] of Object.entries(values)) {
    if (skipped.includes(key)) continue;
    if (before === null) {
      if (value !== undefined) body[key] = dayTime(key, value);
      continue;
    }
    if (valueText(value) === valueText(before[key]) && !(switched && key === needed)) continue;
    if (value !== undefined) body[key] = dayTime(key, value);
    else if (CLEARABLE.includes(key)) body[key] = null;
    else if (KEPT[key]) throw new ApiError(400, KEPT[key]);
  }
  if (before === null) body.routes = [];
  else if (switched && fixed) body.maxDiscount = null; // a cap belongs to a percent discount only
  return body;
}

/** "Chennai → Bengaluru" for each saved route. */
const routeText = (route: unknown, cities: Choice[]) => {
  const city = (side: "pickup" | "drop") =>
    str(pick(route, [`${side}City.name`, `${side}.name`, `${side}CityName`])) ??
    cities.find((c) => c.value === pick(route, [`${side}CityId`, `${side}City.id`]))?.label ??
    "Unknown city";
  return `${city("pickup")} → ${city("drop")}`;
};

/** One coupon for the details page: names instead of ids, rupees on the amounts, then whatever else the API sends. */
export function couponView(data: unknown, choices: CouponChoices) {
  const record = couponRecord(data);
  const used = new Set<string>([...ID, ...RECORD]);
  const shown: Row = {};
  /** Adds a line when the record carries one of the names. */
  const line = (label: string, paths: string[], text: (value: unknown) => unknown) => {
    const path = has(record, paths);
    paths.forEach((p) => used.add(p.split(".")[0]));
    if (path) shown[label] = text(get(record, path));
  };
  const money = (none: string) => (v: unknown) => (v === null ? none : rupeesExact(num(v)));
  const orNone = (none: string) => (v: unknown) => (v === null ? none : v);
  const list = (label: string, key: ListKey, all: string) => {
    const items = listOf(record, key);
    LISTS[key].keys.forEach((k) => used.add(k));
    if (!items) return;
    shown[label] = items.length
      ? items.map((item) => choices[key].find((c) => c.value === item.id)?.label ?? item.name ?? "Unknown").join(", ")
      : all;
  };

  line("code", CODE, (v) => v);
  line("name", NAME, (v) => v);
  line("description", DESCRIPTION, (v) => v);
  line("status", STATUS, (v) => v);
  line("discountType", TYPE, (v) => pretty(String(v)));
  shown.discount = discountText(record);
  [...PERCENT, ...AMOUNT].forEach((p) => used.add(p));
  if (str(pick(record, TYPE)) !== "fixed") line("maxDiscount", MAX_DISCOUNT, money("No cap"));
  else MAX_DISCOUNT.forEach((p) => used.add(p));
  line("minimumFare", MIN_FARE, money("None"));
  line("customerEligibility", ELIGIBILITY, (v) => pretty(String(v)));
  line("totalUseLimit", USAGE_LIMIT, orNone("No limit"));
  line("usesPerCustomer", PER_CUSTOMER, orNone("No limit"));
  line("uses", USES, (v) => v);
  line("startsAt", STARTS, (v) => v);
  // No end: under a name that is not read as a date-time.
  const ends = has(record, ENDS);
  line(ends && get(record, ends) === null ? "endDate" : "endsAt", ENDS, orNone("No end date"));
  line("stackable", STACKABLE, (v) => v);
  line("visible", VISIBLE, (v) => v);
  list("serviceTypes", "serviceTypeIds", "All");
  list("vehicleTypes", "vehicleCategoryIds", "All");
  list("pickupCities", "cityIds", "All");
  used.add("routes");
  if (Array.isArray(record.routes)) shown.routes = record.routes.length ? record.routes.map((r) => routeText(r, choices.cityIds)).join(", ") : "All";

  const rest = dispatchView(Object.fromEntries(Object.entries(record).filter(([k]) => !used.has(k))));
  return { ...shown, ...(isObj(rest) ? rest : {}) };
}

/** NOT CONFIRMED: likely names of one redemption's fields. */
const R_BOOKING = ["bookingReference", "booking.reference", "reference"];
const R_CUSTOMER = ["customer.fullName", "customer.name", "customerName", "user.fullName", "user.name", "booking.passengerName", "customer.mobile", "user.mobile"];
const R_AMOUNT = ["amountDiscounted", "discountAmount", "discount", "amount"];
const R_DATE = ["redeemedAt", "usedAt", "appliedAt", "createdAt"];
const R_STATUS = ["status"];

/** The redemptions as table rows. `unread` = no known field on them, so the caller shows each record as it came. */
export function redemptionList(data: unknown) {
  const own = get(data, "redemptions");
  const records = extractRows(Array.isArray(own) ? own : data);
  const rows: Row[] = records.map((record, i) => {
    const booking = str(pick(record, R_BOOKING));
    const customer = str(pick(record, R_CUSTOMER));
    const amount = num(pick(record, R_AMOUNT));
    const usedAt = str(pick(record, R_DATE));
    const status = str(pick(record, R_STATUS));
    return {
      id: str(pick(record, ID)) ?? String(i),
      ...(booking ? { booking } : {}),
      ...(customer ? { customer } : {}),
      discounted: rupeesExact(amount),
      ...(usedAt ? { usedAt } : {}),
      ...(status ? { status } : {}),
    };
  });
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.booking || r.customer || r.discounted !== "-")
      : isObj(data) && !["redemptions", "items", "data", "results", "rows"].some((k) => Array.isArray(data[k]));
  return { rows, records: records.map((r) => dispatchView(r)), unread };
}
