// features/admin/utils/billing.ts: reads final fare, invoice and credit note answers.
// The API docs do not describe these answers, so every field name below is NOT CONFIRMED. All amounts are rupees.
import { rupeesExact } from "@/shared/utils/format-currency";
import { labelFromKey } from "@/shared/utils/format-text";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import { extractRows, type Row } from "./rows";

/** NOT CONFIRMED: likely names. */
const RECORD = ["finalFare", "invoice", "creditNote", "data"];
const FARE = ["fare", "finalFare", "fareBreakdown", "breakdown", "pricing"];
const LINES = ["lines", "lineItems", "items", "charges", "components", "breakdown"];
const LINE_LABEL = ["label", "name", "title", "description", "type", "code"];
const LINE_AMOUNT = ["amount", "value", "total", "price"];
const NAMED = {
  Subtotal: ["subtotal", "subTotal", "taxableAmount"],
  Discount: ["discount", "discountAmount"],
  Adjustment: ["adjustment", "adjustmentAmount"],
  GST: ["gst", "gstAmount", "tax", "taxAmount", "taxes"],
  Total: ["total", "totalAmount", "grandTotal", "finalTotal", "amount"],
};
const NUMBER = { invoice: ["number", "invoiceNumber"], creditNote: ["number", "creditNoteNumber", "noteNumber"] };
const REFERENCE = ["bookingReference", "booking.reference", "reference"];
const CUSTOMER = ["customer.fullName", "customer.name", "customerName", "billTo.name", "passengerName", "booking.passengerName"];
const INVOICE_OF = ["invoiceNumber", "invoice.number"];
const ISSUED_AT = ["issuedAt", "createdAt", "invoiceDate", "date"];
/** A number under one of these names is a count or a rate, not rupees. */
const NOT_MONEY = /km|hour|minute|rate|percent|distance|seat|count|quantity|version|id$|number$/i;

export type BillLine = { label: string; value: string; strong?: boolean };

/** The record in an answer, whether it is sent as it is or under one of the RECORD names. */
export function billRecord(data: unknown): unknown {
  const inner = RECORD.map((k) => get(data, k)).find(isObj);
  return inner ?? data;
}

/** The money lines of a record, and what is left over for "More details". */
export function readBill(data: unknown): { lines: BillLine[]; rest: Row } {
  const record = billRecord(data);
  if (!isObj(record)) return { lines: [], rest: {} };

  const fareKey = FARE.find((k) => isObj(record[k]));
  const fare = fareKey ? (record[fareKey] as Row) : record;
  const used = new Set<string>(fareKey ? [fareKey] : []);
  const listKey = LINES.find((k) => Array.isArray(fare[k]));
  const namedKeys = new Set(Object.values(NAMED).flat());

  let lines: BillLine[];
  if (listKey) {
    if (fare === record) used.add(listKey);
    lines = (fare[listKey] as unknown[]).filter(isObj).map((item, i) => ({
      label: str(pick(item, LINE_LABEL)) ?? `Charge ${i + 1}`,
      value: rupeesExact(num(pick(item, LINE_AMOUNT))),
    }));
  } else {
    lines = Object.entries(fare)
      .filter(([k, v]) => typeof v === "number" && !namedKeys.has(k) && !NOT_MONEY.test(k))
      .map(([k, v]) => {
        if (fare === record) used.add(k);
        return { label: labelFromKey(k), value: rupeesExact(v as number) };
      });
  }

  for (const [label, names] of Object.entries(NAMED)) {
    const name = names.find((n) => num(fare[n]) !== null) ?? names.find((n) => num(record[n]) !== null);
    if (!name) continue;
    used.add(name);
    lines.push({ label, value: rupeesExact(num(fare[name] ?? record[name])), strong: label === "Total" });
  }

  return { lines, rest: Object.fromEntries(Object.entries(record).filter(([k]) => !used.has(k))) };
}

const amountOf = (record: Row) => num(pick(record, [...NAMED.Total, "fare.total", "finalFare.total"]));

/** One list record as a table row. `number` is what the record's own address uses. */
export function invoiceRow(record: Row): Row {
  const number = str(pick(record, NUMBER.invoice));
  return {
    id: number,
    number,
    reference: str(pick(record, REFERENCE)),
    customer: str(pick(record, CUSTOMER)),
    amount: rupeesExact(amountOf(record)),
    issuedAt: str(pick(record, ISSUED_AT)),
  };
}

export function creditNoteRow(record: Row): Row {
  const number = str(pick(record, NUMBER.creditNote));
  return {
    id: number,
    number,
    invoice: str(pick(record, INVOICE_OF)),
    reference: str(pick(record, REFERENCE)),
    amount: rupeesExact(amountOf(record)),
    reason: str(record.reason),
    issuedAt: str(pick(record, ISSUED_AT)),
  };
}

/** The records of a list answer: the usual list shapes, or a list under its own name. */
export function billList(data: unknown, key: "invoices" | "creditNotes") {
  const own = get(data, key);
  const records = extractRows(Array.isArray(own) ? own : data);
  const rows = records.map(key === "invoices" ? invoiceRow : creditNoteRow);
  // An answer with no list in it, or no number on its rows, is not one the table can show.
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.number)
      : isObj(data) && ![key, "items", "data", "results", "rows"].some((k) => Array.isArray(data[k]));
  return { rows, unread };
}
