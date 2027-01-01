// features/bookings/utils/reschedule.ts: reads reschedule previews and the change history (customer and admin).
// The API docs do not describe these answers, so every field name below is NOT CONFIRMED. Amounts are rupees.
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { rupeesExact } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { labelFromKey } from "@/shared/utils/format-text";
import { get, isObj, num, pick, str, type Json } from "@/shared/utils/pick";
import { errorCode } from "./read-booking";

/** NOT CONFIRMED: likely names. */
const WRAPPERS = ["preview", "reschedule", "quote", "result", "data"];
const CURRENT = ["currentTotal", "oldTotal", "previousTotal", "currentFare.total", "oldFare.total", "currentFare", "oldFare"];
const NEW = ["newTotal", "newFare.total", "fare.total", "quotedTotal", "newFare", "total"];
const DIFFERENCE = ["difference", "priceDifference", "fareDifference", "amountDifference", "delta"];
const EXTRA = ["additionalAmount", "extraAmount", "amountDue", "additionalPayment", "balanceDue", "payment.amountDue"];
const REFUND = ["refundAmount", "refundDue", "refund.amount", "refund"];
const CHARGE = ["rescheduleFee", "rescheduleCharge", "fee", "charge"];
const NEEDS_PAYMENT = ["requiresPayment", "paymentRequired", "additionalPaymentRequired"];
const ALLOWED = ["allowed", "canReschedule", "reschedulable", "eligible"];
const LEFT = ["reschedulesLeft", "remainingReschedules", "reschedulesRemaining"];
const UNTIL = ["rescheduleUntil", "cutoffAt", "cutOffAt", "deadline"];
const MESSAGES = ["message", "paymentMessage", "notice", "note", "warning", "warnings", "rules", "rule", "reasons"];

const LISTS = ["changes", "history", "items", "data", "results", "rows"];
const CHANGED_AT = ["createdAt", "changedAt", "at", "timestamp", "date"];
const KIND = ["type", "action", "changeType", "event", "kind"];
const ABOUT = ["summary", "description", "message"];
const BY = ["changedBy.name", "changedBy.fullName", "actor.name", "actor.fullName", "user.name", "changedByName", "actorName", "changedByRole", "actorType", "changedBy", "by"];
const REASON = ["reason", "note"];
const OLD = ["from", "old", "oldValue", "before", "previous"];
const NEXT = ["to", "new", "newValue", "after", "next"];
const PAIRS: [string, string][] = [["before", "after"], ["oldValues", "newValues"], ["previous", "updated"], ["old", "new"]];
/** Flat entries such as { previousPickupAt, newPickupAt }. */
const FLAT = ["PickupAt", "ReturnAt", "Total"];

/** Messages for the `code` the API puts in an error body. */
const CODE_MESSAGES: Record<string, string> = { PICKUP_TIME_PASSED: "That time has already passed" };
export const changeError = (e: unknown) => CODE_MESSAGES[errorCode(e) ?? ""] ?? errorMessage(e);
/** No answer or a server error: nobody can tell whether the change was made. */
export const isUnsure = (e: unknown) => !isApiError(e) || e.status === 0 || e.status === 408 || e.status >= 500;

const words = (v: string) => labelFromKey(v.replace(/[.-]/g, "_"));

/** Strings, or objects carrying a message, from a string or a list. */
function texts(value: unknown): string[] {
  if (typeof value === "string") return value ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(texts);
  return isObj(value) ? texts(pick(value, ["message", "text", "description"])) : [];
}

const flag = (v: unknown) => (typeof v === "boolean" ? v : null);

/** What GET .../reschedule (or the POST's answer) says, in plain words. */
export function readPreview(answer: unknown) {
  const inner = WRAPPERS.map((k) => get(answer, k)).find(isObj);
  const data: Json = isObj(answer) ? { ...answer, ...inner } : {};
  const amount = (names: string[]) => names.map((n) => num(get(data, n))).find((v) => v !== null) ?? null;
  const line = (label: string, value: number | null) => (value === null ? [] : [{ label, value: rupeesExact(value) }]);

  const difference = amount(DIFFERENCE);
  const extra = amount(EXTRA);
  const prices = [
    ...line("Current fare", amount(CURRENT)),
    ...line("New fare", amount(NEW)),
    ...(difference === null
      ? []
      : [{ label: "Price difference", value: difference === 0 ? "No change" : `${rupeesExact(Math.abs(difference))} ${difference > 0 ? "more" : "less"}` }]),
    ...line("Reschedule charge", amount(CHARGE)),
    ...line("Extra to pay", extra || null),
    ...line("Refund", amount(REFUND) || null),
  ];
  const left = amount(LEFT);
  const until = str(pick(data, UNTIL));
  const limits = [
    ...(left === null ? [] : [{ label: "Reschedules left", value: String(left) }]),
    ...(until ? [{ label: "Can be changed until", value: formatWhen(until) }] : []),
  ];
  const messages = [...new Set(MESSAGES.flatMap((k) => texts(data[k])))];
  const blocked = ALLOWED.some((k) => flag(data[k]) === false);
  const needsPayment = (extra ?? 0) > 0 || NEEDS_PAYMENT.some((k) => flag(data[k]) === true);

  return { prices, limits, messages, blocked, needsPayment, extra };
}

/** What to say about money after a reschedule: "" when the API says nothing. */
export function paymentNotice(answer: unknown) {
  const { needsPayment, extra, messages } = readPreview(answer);
  if (!needsPayment) return messages.join(" ");
  const said = messages.length > 0 ? messages.join(" ") : "The new price needs an extra payment.";
  return extra ? `${said} Extra to pay: ${rupeesExact(extra)}.` : said;
}

const HIDDEN = /^(id|_id|uuid)$|(Id|_id)$/;

function show(value: unknown, key: string): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return /fare|total|amount|price|charge|fee/i.test(key) ? rupeesExact(value) : String(value);
  if (typeof value === "string") return /^\d{4}-\d{2}-\d{2}T/.test(value) ? formatWhen(value) : value;
  if (Array.isArray(value)) return value.map((v) => show(v, key)).join(", ");
  return Object.entries(value as Json).filter(([k]) => !HIDDEN.test(k)).map(([k, v]) => `${words(k)}: ${show(v, k)}`).join(", ") || "-";
}

const moved = (key: string, from: unknown, to: unknown) => `${words(key)}: ${show(from, key)} → ${show(to, key)}`;
const first = (o: Json, names: string[]) => names.map((n) => o[n]).find((v) => v !== undefined);

function changeLines(entry: Json): string[] {
  const changes = entry.changes ?? entry.diff;
  if (Array.isArray(changes))
    return changes.filter(isObj).map((c) => moved(str(pick(c, ["field", "name", "key"])) ?? "value", first(c, OLD), first(c, NEXT)));
  if (isObj(changes))
    return Object.entries(changes)
      .filter(([k]) => !HIDDEN.test(k))
      .map(([k, c]) => (isObj(c) ? moved(k, first(c, OLD), first(c, NEXT)) : Array.isArray(c) && c.length === 2 ? moved(k, c[0], c[1]) : `${words(k)}: ${show(c, k)}`));

  for (const [a, b] of PAIRS) {
    const [from, to] = [entry[a], entry[b]];
    if (isObj(from) && isObj(to))
      return Object.keys({ ...from, ...to })
        .filter((k) => !HIDDEN.test(k) && show(from[k], k) !== show(to[k], k))
        .map((k) => moved(k, from[k], to[k]));
  }

  const field = str(entry.field);
  if (field) return [moved(field, first(entry, OLD), first(entry, NEXT))];

  return FLAT.flatMap((name) => {
    const from = entry[`previous${name}`] ?? entry[`old${name}`];
    const key = name[0].toLowerCase() + name.slice(1);
    const to = entry[`new${name}`] ?? entry[key];
    return from === undefined ? [] : [moved(key, from, to)];
  });
}

export type Change = { at: string | null; title: string; about: string | null; by: string | null; reason: string | null; lines: string[] };

/** GET .../changes, newest first. */
export function readChanges(answer: unknown): Change[] {
  const list = Array.isArray(answer) ? answer : (LISTS.map((k) => get(answer, k)).find(Array.isArray) ?? []);
  const time = (c: Change) => (c.at ? Date.parse(c.at) || 0 : 0);
  return list
    .filter(isObj)
    .map((entry) => {
      const kind = str(pick(entry, KIND));
      return {
        at: str(pick(entry, CHANGED_AT)),
        title: kind ? words(kind) : "Booking changed",
        about: str(pick(entry, ABOUT)),
        by: str(pick(entry, BY)),
        reason: str(pick(entry, REASON)),
        lines: changeLines(entry),
      };
    })
    .sort((a, b) => time(b) - time(a));
}
