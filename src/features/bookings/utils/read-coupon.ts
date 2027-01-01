// features/bookings/utils/read-coupon.ts: reads the coupon offers and the answer of a code check.
// The API docs do not describe either answer, so every field name below is NOT CONFIRMED. Amounts are rupees, and are
// only ever the API's own: nothing is worked out here.
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import { readList } from "./read-booking";

/** NOT CONFIRMED: likely names. */
const LIST = ["offers", "coupons"];
const RESULTS = ["results", "coupons", "codes", "applied", "rejected", "data"];
const CODE = ["code", "couponCode", "coupon.code"];
const TITLE = ["name", "title", "coupon.name"];
const TEXT = ["description", "summary", "terms"];
const FLAGS = ["valid", "isValid", "applied", "eligible", "accepted", "ok"];
const REASON = ["message", "reason", "error.message", "error"];
const DISCOUNT = ["totalDiscount", "discount", "discountAmount", "amountDiscounted", "fare.discount"];
const TOTAL = ["payable", "totalPayable", "payableAmount", "totalAfterDiscount", "finalTotal", "total", "totalAmount", "fare.total"];

const REFUSED = "This code cannot be used for this booking.";
const UNREAD = "We could not check this code. You can book without it.";

export type Offer = { code: string; title: string | null; text: string | null };

export function readOffers(data: unknown): Offer[] {
  const own = LIST.map((k) => get(data, k)).find(Array.isArray);
  return (own ?? readList(data)).flatMap((o) => {
    const code = str(pick(o, CODE));
    return code ? [{ code, title: str(pick(o, TITLE)), text: str(pick(o, TEXT)) }] : [];
  });
}

export type CouponAnswer =
  | { ok: true; discount: number | null; total: number | null }
  | { ok: false; message: string };

/** What the API said about one code. Anything that does not clearly accept it counts as not applied. */
export function readCheck(data: unknown, code: string): CouponAnswer {
  const same = (item: unknown) => str(pick(item, CODE))?.toUpperCase() === code;
  const lists = Array.isArray(data) ? [{ name: "", items: data }] : RESULTS.map((name) => ({ name, items: get(data, name) }));
  let entry: unknown = data;
  let listedAs = "";
  for (const { name, items } of lists) {
    const found = Array.isArray(items) ? items.find(same) : undefined;
    if (found !== undefined) {
      entry = found;
      listedAs = name;
      break;
    }
  }

  const flag = pick(entry, FLAGS) ?? pick(data, FLAGS);
  const discount = num(pick(data, DISCOUNT)) ?? num(pick(entry, DISCOUNT));
  const reason = str(pick(entry, REASON)) ?? str(pick(data, ["message", "reason"]));
  // Refused: a "no" flag, a place in the refused list, or no "yes" and no amount off.
  if (flag === false || listedAs === "rejected") return { ok: false, message: reason ?? REFUSED };
  if (flag !== true && !(discount !== null && discount > 0)) return { ok: false, message: reason ?? (isObj(data) ? UNREAD : REFUSED) };

  return { ok: true, discount, total: num(pick(data, TOTAL)) ?? num(pick(entry, TOTAL)) };
}
