// features/admin/utils/settlements.ts: reads admin settlements and builds the request bodies.
// The API docs do not describe the answers, so every field name below is NOT CONFIRMED. Amounts are rupees.
import { rupeesExact } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import { extractRows, type Row } from "./rows";

/** NOT CONFIRMED: likely names. */
const RECORD = ["settlement", "data"];
const REFERENCE = ["reference", "settlementReference", "number"];
const STATUS = ["status", "settlementStatus", "state"];
const VENDOR_NAME = ["vendor.displayName", "vendor.name", "vendor.legalName", "vendorName"];
const VENDOR_ID = ["vendorId", "vendor.id"];
const FROM = ["periodStart", "periodFrom", "fromDate", "period.from", "period.start"];
const TO = ["periodEnd", "periodTo", "toDate", "upTo", "period.to", "period.end"];
const AMOUNT = ["netPayable", "netAmount", "payoutAmount", "totalPayable", "amount", "totalAmount", "total"];
const CREATED_AT = ["createdAt", "generatedAt", "date"];

/** A number under a name like these is money... */
const MONEY = /amount|total|gross|net|payable|payout|commission|fare|earning|deduction|adjustment|share|charge|fee|tds|gst|tax|toll|parking/i;
/** ...unless the name says it is something else. */
const NOT_MONEY = /paise|percent|rate|count|quantity|number|(trips|bookings|lines|items|km|id)$/i;

/** The settlement's status filter, as the API documents it. */
export const SETTLEMENT_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
];

const vendorOf = (record: unknown, names: Map<string, string>) =>
  str(pick(record, VENDOR_NAME)) ?? names.get(String(pick(record, VENDOR_ID) ?? "")) ?? null;

/** "1 Dec 2026, 12:00 am to 31 Dec 2026, 11:59 pm", with whichever ends the API sends. */
function periodOf(record: unknown) {
  const [from, to] = [str(pick(record, FROM)), str(pick(record, TO))];
  if (from && to) return `${formatWhen(from)} to ${formatWhen(to)}`;
  return from ? `From ${formatWhen(from)}` : to ? `Up to ${formatWhen(to)}` : null;
}

export function settlementList(data: unknown, names: Map<string, string>) {
  const own = get(data, "settlements");
  const records = extractRows(Array.isArray(own) ? own : data);
  const rows: Row[] = records.map((record) => {
    const reference = str(pick(record, REFERENCE));
    return {
      id: reference,
      reference,
      vendor: vendorOf(record, names),
      status: str(pick(record, STATUS)),
      period: periodOf(record),
      amount: rupeesExact(num(pick(record, AMOUNT))),
      createdAt: str(pick(record, CREATED_AT)),
    };
  });
  // An answer with no list in it, or no reference on its rows, is not one the table can show.
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.reference)
      : isObj(data) && !["settlements", "items", "data", "results", "rows"].some((k) => Array.isArray(data[k]));
  return { rows, unread };
}

/** Every money number written as rupees, at any depth. */
function withMoney(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((v) => withMoney(v, key));
  if (isObj(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withMoney(v, k)]));
  return typeof value === "number" && MONEY.test(key) && !NOT_MONEY.test(key) ? rupeesExact(value) : value;
}

/** One settlement for the details page: reference, vendor, status and period first, then everything else. */
export function settlementView(data: unknown, names: Map<string, string>) {
  const inner = RECORD.map((k) => get(data, k)).find(isObj);
  // { settlement: {...}, lines: [...] }: what sits beside the record belongs to it.
  const record: Row = !isObj(data) ? {} : inner ? { ...Object.fromEntries(Object.entries(data).filter(([k]) => !RECORD.includes(k))), ...inner } : data;

  const vendor = vendorOf(record, names);
  const period = periodOf(record);
  const status = str(pick(record, STATUS));
  const used = new Set([...REFERENCE, ...STATUS, ...FROM, ...TO].map((name) => name.split(".")[0]));
  if (vendor) ["vendor", "vendorName", "vendorId"].forEach((k) => used.add(k));
  const rest = Object.fromEntries(Object.entries(record).filter(([k]) => !used.has(k)));
  const amount = num(pick(record, AMOUNT));

  return {
    shown:
      Object.keys(record).length === 0
        ? record
        : {
            reference: str(pick(record, REFERENCE)) ?? "-",
            ...(vendor ? { vendor } : {}),
            status: status ?? "-",
            ...(period ? { period } : {}),
            ...(withMoney(rest) as Row),
          },
    status: status?.toLowerCase() ?? "",
    vendor,
    amount: rupeesExact(amount),
  };
}

/** India time on a picked day ("2026-12-31"), `addHours` after it starts, as ISO. */
const istTime = (date: unknown, addHours: number) => new Date(Date.parse(`${String(date)}T00:00:00+05:30`) + addHours * 3_600_000);

/** "Up to" a day includes that day: the API takes what was issued before this instant. */
export const newSettlementBody = ({ upTo, ...rest }: Row): Row => (upTo ? { ...rest, upTo: istTime(upTo, 24).toISOString() } : rest);

/** A paid date is sent as noon that day; for today, as now when noon is still to come. A later day goes as picked. */
export const paidBody = ({ paidAt, ...rest }: Row): Row => {
  if (!paidAt) return rest;
  const noon = istTime(paidAt, 12).getTime();
  const started = istTime(paidAt, 0).getTime() <= Date.now();
  return { ...rest, paidAt: new Date(started ? Math.min(noon, Date.now()) : noon).toISOString() };
};
