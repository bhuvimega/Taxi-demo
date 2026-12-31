// features/vendor/utils/earnings.ts: earnings and settlements as the pages show them.
// The API docs do not describe these answers. Nothing is renamed, added up or filled in: what the API sends is shown.
import { extractRows, type Row } from "@/features/admin/utils/rows";
import { isObj, str } from "@/shared/utils/pick";

/** The vendor's own internal ids mean nothing to them. */
const HIDDEN = ["id", "vendorId", "vendor"];
/** The names extractRows() reads a list from. */
const LISTS = ["items", "data", "results", "rows"];

const clean = (value: Row): Row => Object.fromEntries(Object.entries(value).filter(([key]) => !HIDDEN.includes(key)));

export type Records = {
  /** null when the answer is not a list we recognise; `rest` then holds all of it. */
  rows: { reference: string; data: Row }[] | null;
  /** What the answer holds besides the list, e.g. totals or paging sent by the API. */
  rest: unknown;
};

export function readRecords(answer: unknown): Records {
  const key = isObj(answer) ? LISTS.find((k) => Array.isArray(answer[k])) : undefined;
  if (!Array.isArray(answer) && !key) return { rows: null, rest: isObj(answer) ? clean(answer) : answer };
  return {
    // "reference" is the name the API docs give the settlement's address: /vendor/settlements/{reference}.
    rows: extractRows(answer).map((row) => ({ reference: str(row.reference) ?? "", data: clean(row) })),
    rest: isObj(answer) ? clean(Object.fromEntries(Object.entries(answer).filter(([k]) => k !== key))) : {},
  };
}

export const readSettlement = (answer: unknown): unknown => (isObj(answer) ? clean(answer) : answer);

/** Whether there is anything to show. */
export const hasContent = (value: unknown) =>
  isObj(value) ? Object.keys(value).length > 0 : Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined && value !== "";
