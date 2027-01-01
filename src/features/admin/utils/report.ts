// features/admin/utils/report.ts: dashboard and report answers as cards and tables.
// The API docs do not describe these answers, so nothing is renamed, added up or left out on purpose:
// whatever the API sends is shown. Which numbers are money is judged from the field names (NOT CONFIRMED).
import { formatDateLong, formatWhen } from "@/shared/utils/format-date";
import { rupeesExact } from "@/shared/utils/format-currency";
import { cell, isScalar } from "@/shared/utils/format-value";
import { labelFromKey } from "@/shared/utils/format-text";
import { isObj } from "@/shared/utils/pick";
import { pretty, type Row } from "./rows";

/** The report names and groupBy values the API documents. */
export const REPORTS = [
  { value: "bookings", label: "Bookings", groupBy: ["day", "status", "service", "vehicle", "route", "city"] },
  { value: "revenue", label: "Revenue", groupBy: ["day", "service", "route", "vehicle"] },
];

const MONEY = /amount|revenue|fare|earning|value|gst|tax|commission|payout|price|charge|discount|collect|gross|net|payable|receivable|sales|inr|rupee/i;
const COUNT = /count|number|trip|booking|rate$|percent|pct|rating|km|distance|hour|minute|day|driver|vehicle|vendor|customer/i;

/** "revenue" or "bookings.totalValue" is money; "bookings.total" or "acceptanceRate" is not. Paise are never converted. */
export function isMoney(path: string[]) {
  const key = path[path.length - 1] ?? "";
  if (/paise|count|percent|pct|Rate$|^rate$/i.test(key)) return false;
  if (MONEY.test(key)) return true;
  // A general word ("total", "paid", "pending") takes its meaning from the group it is in.
  return !COUNT.test(key) && path.slice(0, -1).some((p) => MONEY.test(p));
}

/** One value as text. */
export function show(v: unknown, path: string[]): string {
  if (typeof v === "number") return isMoney(path) ? rupeesExact(v) : new Intl.NumberFormat("en-IN").format(v);
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return formatDateLong(v);
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return formatWhen(v);
    if (/^-?\d+(\.\d+)?$/.test(v) && isMoney(path)) return rupeesExact(Number(v));
    if (/^[a-z]+(_[a-z]+)*$/.test(v)) return pretty(v);
  }
  return cell(v);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** What was asked, sent back by the API: not a figure. */
const ECHO = ["from", "to", "groupBy", "format", "report", "range", "period"];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A list item as a flat table row: {driver: {name}} -> driverName. Internal ids are left out. */
function flat(item: unknown, path: string[], prefix = ""): [string, string][] {
  if (!isObj(item)) return [[prefix || "value", show(item, path)]];
  return Object.entries(item).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}${capital(k)}` : k;
    if (typeof v === "string" && UUID.test(v)) return [];
    if (isObj(v)) return flat(v, [...path, k], key);
    const text = Array.isArray(v) && v.every(isScalar) ? v.map((x) => show(x, [...path, k])).join(", ") || "-" : show(v, [...path, k]);
    return [[key, text]];
  });
}

export type Figure = { label: string; value: string };
export type Table = { title: string; rows: Row[]; columns: string[] };

function toTable(title: string, list: unknown[], path: string[]): Table {
  const rows: Row[] = list.map((item) => Object.fromEntries(flat(item, path)));
  return { title, rows, columns: [...new Set(rows.flatMap((r) => Object.keys(r)))] };
}

/** Plain numbers and words become cards ("Revenue: total"); every list becomes a table. */
export function readReport(data: unknown): { figures: Figure[]; tables: Table[] } {
  const figures: Figure[] = [];
  const tables: Table[] = [];
  const walk = (value: unknown, path: string[]) => {
    const label = path.map((p, i) => (i ? labelFromKey(p).toLowerCase() : labelFromKey(p))).join(": ").replace(/\bgst\b/i, "GST");
    if (Array.isArray(value) && value.some(isObj)) tables.push(toTable(label, value, path));
    else if (isObj(value))
      Object.entries(value)
        .filter(([k, v]) => !(path.length === 0 && ECHO.includes(k)) && !(typeof v === "string" && UUID.test(v)))
        .forEach(([k, v]) => walk(v, [...path, k]));
    else if (path.length && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0))
      figures.push({ label, value: Array.isArray(value) ? value.map((v) => show(v, path)).join(", ") : show(value, path) });
  };
  // An answer wrapped in {data: ...} is read from inside it.
  const inner = isObj(data) && Object.keys(data).length === 1 && "data" in data ? data.data : data;
  walk(inner, []);
  return { figures, tables: tables.filter((t) => t.rows.length > 0) };
}
