// features/bookings/utils/read-coupon.ts: reads the coupon offers and the answer of a code check.
// The API docs do not describe either answer. The `fare` of an accepted code is read as a real answer sent it; every other
// field name below is NOT CONFIRMED. Amounts are rupees, and are only ever the API's own: nothing is worked out here.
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

/** The fare with the code applied. `lines` are the charges only: the discount and tax have their own rows. */
export type CouponFare = {
  lines: { label: string; amount: number }[];
  subtotal: number;
  discount: number;
  tax: number;
  gstPercent: number | null;
  total: number;
};

/** Null unless every figure is there, so a half-read fare is never shown. */
function readFare(data: unknown): CouponFare | null {
  const list = get(data, "fare.lines");
  if (!Array.isArray(list)) return null;
  const charges = list.filter((l) => !["discount", "tax"].includes(str(get(l, "code")) ?? ""));
  const lines = charges.flatMap((l) => {
    const label = str(pick(l, ["label", "name", "code"]));
    const amount = num(get(l, "amount"));
    return label && amount !== null ? [{ label, amount }] : [];
  });
  const [subtotal, discount, tax, total] = ["subtotal", "discount", "tax", "total"].map((k) => num(get(data, `fare.${k}`)));
  if (lines.length === 0 || lines.length !== charges.length || subtotal === null || discount === null || tax === null || total === null) return null;
  return { lines, subtotal, discount, tax, gstPercent: num(get(data, "fare.gstRatePercent")), total };
}

export type CouponAnswer =
  | { ok: true; discount: number | null; total: number | null; fare: CouponFare | null }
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

  const fare = readFare(data);
  return { ok: true, discount, total: fare?.total ?? num(pick(data, TOTAL)) ?? num(pick(entry, TOTAL)), fare };
}
