// features/bookings/utils/read-final-fare.ts: reads the customer's final fare and payments answers.
// The API docs do not describe them, so every field name below is NOT CONFIRMED. Amounts are rupees.
import { billRecord, readBill, type BillLine } from "@/features/admin/utils/billing";
import { rupeesExact } from "@/shared/utils/format-currency";
import { get, isObj, num, pick, str, type Json } from "@/shared/utils/pick";

const PAID = ["paidAmount", "amountPaid", "totalPaid", "alreadyPaid", "paid", "advancePaid"];
const DUE = ["balanceDue", "amountDue", "dueAmount", "balanceAmount", "outstandingAmount", "payableAmount", "balance", "due"];
const EXTRAS = ["extras", "extraCharges"];
const FARE = ["fare", "finalFare", "fareBreakdown", "breakdown", "pricing"];

const LISTS = ["payments", "items", "data", "results", "rows"];
const AMOUNT = ["amount"]; // rupees; "amountPaise" is never shown or divided
const AT = ["paidAt", "capturedAt", "createdAt", "date"];

export type FinalFare = { lines: BillLine[]; total: string | null; paid: number | null; due: number | null };

const without = (o: Json): Json => Object.fromEntries(Object.entries(o).filter(([k]) => ![...PAID, ...DUE].includes(k)));

export function readFinalFare(answer: unknown): FinalFare {
  const record = billRecord(answer);
  // Paid and due may sit beside the fare, inside it, or on the answer around it.
  const places = [record, ...FARE.map((k) => get(record, k)), answer].filter(isObj);
  const amount = (names: string[]) => places.flatMap((o) => names.map((n) => num(o[n]))).find((v) => v !== null) ?? null;

  // Taken out before readBill(), so they are not listed as charges too.
  const clean = isObj(record)
    ? Object.fromEntries(Object.entries(without(record)).map(([k, v]) => [k, FARE.includes(k) && isObj(v) ? without(v) : v]))
    : record;
  const bill = readBill(clean).lines;
  const extras = places.flatMap((o) => EXTRAS.map((k) => o[k])).find(Array.isArray) ?? [];

  return {
    lines: [
      ...bill.filter((l) => l.label !== "Total"),
      ...extras.filter(isObj).map((item, i) => ({
        label: str(pick(item, ["label", "name", "title", "description", "type"])) ?? `Extra ${i + 1}`,
        value: rupeesExact(num(pick(item, ["amount", "value", "total"]))),
      })),
    ],
    total: bill.find((l) => l.label === "Total")?.value ?? null,
    paid: amount(PAID),
    due: amount(DUE),
  };
}

export type Payment = { at: string | null; amount: number | null; status: string | null; purpose: string | null; method: string | null };

/** Newest first. */
export function readPayments(answer: unknown): Payment[] {
  const list = Array.isArray(answer) ? answer : (LISTS.map((k) => get(answer, k)).find(Array.isArray) ?? []);
  const time = (p: Payment) => (p.at ? Date.parse(p.at) || 0 : 0);
  return list
    .filter(isObj)
    .map((p) => ({
      at: str(pick(p, AT)),
      amount: num(pick(p, AMOUNT)),
      status: str(pick(p, ["status", "paymentStatus"])),
      purpose: str(pick(p, ["purpose", "type"])),
      method: str(pick(p, ["method", "paymentMethod"])),
    }))
    .sort((a, b) => time(b) - time(a));
}
