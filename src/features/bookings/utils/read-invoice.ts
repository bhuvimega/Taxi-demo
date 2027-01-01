// features/bookings/utils/read-invoice.ts: reads a booking's invoice answer.
// The API docs do not describe it, so every field name below is NOT CONFIRMED.
import { get, isObj, pick, str } from "@/shared/utils/pick";

const RECORD = ["invoice", "data"];
const CREDIT_NOTES = ["creditNotes", "credit_notes"];
const CREDIT_NUMBER = ["number", "creditNoteNumber", "noteNumber"];

export type LiveInvoice = { exists: boolean; creditNotes: string[] };

export function readInvoice(data: unknown): LiveInvoice {
  const record = RECORD.map((k) => get(data, k)).find(isObj) ?? data;
  const list = pick(record, CREDIT_NOTES) ?? pick(data, CREDIT_NOTES);
  return {
    // An empty answer, or { invoice: null }, means there is no invoice.
    exists: isObj(record) && Object.values(record).some((v) => v !== null),
    creditNotes: (Array.isArray(list) ? list : []).flatMap((n) => str(pick(n, CREDIT_NUMBER)) ?? []),
  };
}
