// features/admin/utils/refunds.ts: reads the admin refunds list.
// The API docs do not describe the answer, so every field name below is NOT CONFIRMED. Amounts are rupees.
import { rupeesExact } from "@/shared/utils/format-currency";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import { extractRows, type Row } from "./rows";

/** NOT CONFIRMED: likely names. */
const ID = ["id", "refundId"];
const REFERENCE = ["bookingReference", "booking.reference", "payment.bookingReference", "payment.booking.reference", "reference"];
const AMOUNT = ["amount", "refundAmount", "amountInr", "amountRupees"];
const STATUS = ["status", "refundStatus", "state"];
const CREATED_AT = ["createdAt", "requestedAt", "initiatedAt", "date"];
const FAILURE = ["failureReason", "failedReason", "errorDescription", "error.description", "error.message", "errorMessage", "lastError"];

/** One list record as a table row. The failure reason is only there when the record has one. */
function refundRow(record: Row): Row {
  const text = (paths: string[]) => str(pick(record, paths));
  const failureReason = text(FAILURE);
  return {
    id: str(pick(record, ID)) ?? num(pick(record, ID)),
    reference: text(REFERENCE),
    amount: rupeesExact(num(pick(record, AMOUNT))),
    status: text(STATUS),
    createdAt: text(CREATED_AT),
    ...(failureReason ? { failureReason } : {}),
  };
}

/** The rows of a list answer, with each row's own record. */
export function refundList(data: unknown) {
  const own = get(data, "refunds");
  const records = extractRows(Array.isArray(own) ? own : data);
  const rows = records.map(refundRow);
  // An answer with no list in it, or neither a booking reference nor a status on its rows, is not one the table can show.
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.reference || r.status)
      : isObj(data) && !["refunds", "items", "data", "results", "rows"].some((k) => Array.isArray(data[k]));
  return { rows, records, unread };
}

/** The API's documented status filter (GET /admin/refunds?status=). */
export const REFUND_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "processed", label: "Processed" },
  { value: "failed", label: "Failed" },
];

/** Only a refund that looks failed can be retried, and only when its id is known. */
export const canRetry = (row: Row) => row.id !== null && /fail/i.test(String(row.status ?? ""));

/** A record for the details view: every field, with amounts written as rupees (a "...Paise" field stays as it is). */
export function withRupees(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((v) => withRupees(v, key));
  if (isObj(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withRupees(v, k)]));
  return typeof value === "number" && /amount/i.test(key) && !/paise/i.test(key) ? rupeesExact(value) : value;
}
