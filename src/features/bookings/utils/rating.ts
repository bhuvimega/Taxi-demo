// features/bookings/utils/rating.ts: reads trip ratings, for the customer's card and the admin and vendor lists.
// The API documents the request bodies but not its answers, so every field name read here is NOT CONFIRMED.
import { extractRows, pretty, type Row } from "@/features/admin/utils/rows";
import { labelFromKey } from "@/shared/utils/format-text";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";

/** NOT CONFIRMED: likely names. */
const ID = ["id", "ratingId"];
const STARS = ["stars", "rating", "score", "overall"];
const ASPECTS = ["aspects", "aspectRatings"];
const TAGS = ["tags"];
const COMMENT = ["comment", "review", "feedback"];
const REFERENCE = ["bookingReference", "booking.reference", "trip.reference", "trip.bookingReference", "reference"];
const DRIVER = ["driver.fullName", "driver.name", "driverName", "driver"];
const VENDOR = ["vendor.displayName", "vendor.name", "vendor.businessName", "vendorName", "vendor"];
const RATED_AT = ["at", "createdAt", "ratedAt", "submittedAt", "created_at", "updatedAt"];
const KEY = ["key", "value", "code", "id"];
const NAME = ["label", "name", "title"];

export type Choice = { value: string; label: string };

const choice = (value: string, label?: string | null): Choice => ({ value, label: label ?? labelFromKey(value) });

/** A list of keys or of {key, label} objects, or a {key: label} object. */
function choices(list: unknown): Choice[] {
  if (Array.isArray(list))
    return list.flatMap((item) => {
      const key = str(item) ?? str(pick(item, KEY));
      return key ? [choice(key, str(pick(item, NAME)))] : [];
    });
  return isObj(list) ? Object.entries(list).map(([key, label]) => choice(key, str(label) ?? str(pick(label, NAME)))) : [];
}

/** GET /ratings/options: the aspects and tags that can be used. */
export const readOptions = (data: unknown) => ({ aspects: choices(get(data, "aspects")), tags: choices(get(data, "tags")) });

const stars = (v: unknown) => {
  const n = num(v);
  return n !== null && n >= 1 && n <= 5 ? Math.round(n) : 0;
};

/** {punctuality: 5} or [{key: "punctuality", value: 5}]. */
function aspectsOf(r: unknown): Record<string, number> {
  const own = pick(r, ASPECTS);
  const list: [string, unknown][] = Array.isArray(own)
    ? own.flatMap((a) => {
        const key = str(pick(a, ["key", "aspect", "code", "name"]));
        return key ? [[key, pick(a, ["value", "stars", "rating", "score"])] as [string, unknown]] : [];
      })
    : isObj(own) ? Object.entries(own) : [];
  return Object.fromEntries(list.map(([key, v]) => [key, stars(v)]).filter(([, v]) => v));
}

const tagsOf = (r: unknown) => {
  const own = pick(r, TAGS);
  return Array.isArray(own) ? own.flatMap((t) => str(t) ?? str(pick(t, KEY)) ?? []) : [];
};

export type Rating = { stars: number; aspects: Record<string, number>; tags: string[]; comment: string };

/** The customer's own rating, or null when the answer holds none. */
export function readRating(data: unknown): Rating | null {
  const inner = get(data, "rating");
  const r = isObj(inner) ? inner : data;
  const given = stars(pick(r, STARS));
  return given ? { stars: given, aspects: aspectsOf(r), tags: tagsOf(r), comment: str(pick(r, COMMENT)) ?? "" } : null;
}

const listOf = (data: unknown) => {
  const ratings = get(data, "ratings");
  const own = Array.isArray(ratings) ? ratings : get(data, "recent"); // the vendor's "ratings" is a count
  const list = Array.isArray(own) ? own.filter(isObj) : extractRows(data);
  const unread = data !== null && data !== undefined && !Array.isArray(data) && !Array.isArray(own) && !["items", "data", "results", "rows"].some((k) => Array.isArray(get(data, k)));
  return { list, unread };
};

const newest = (a: unknown, b: unknown) => (Date.parse(String(pick(b, RATED_AT) ?? "")) || 0) - (Date.parse(String(pick(a, RATED_AT) ?? "")) || 0);
const tagWords = (r: unknown) => tagsOf(r).map((t) => pretty(t)).join(", ");

/** "Hidden", "Visible", or "" when the API does not say. */
function visibility(r: unknown) {
  const hidden = pick(r, ["hidden", "isHidden"]);
  if (typeof hidden === "boolean") return hidden ? "Hidden" : "Visible";
  // "hidden" is {at, reason} for a hidden rating and null for a visible one.
  if (isObj(hidden)) return "Hidden";
  if (get(r, "hidden") === null) return "Visible";
  const status = str(pick(r, ["status", "visibility"]))?.toLowerCase();
  if (pick(r, ["hiddenAt"]) || status === "hidden") return "Hidden";
  return status === "visible" || get(r, "hiddenAt") === null ? "Visible" : "";
}

/** The admin list as table rows, newest first. `unread` = the answer holds no list we know. */
export function adminRatings(data: unknown) {
  const { list, unread } = listOf(data);
  const rows: Row[] = [...list].sort(newest).map((r) => ({
    id: str(pick(r, ID)) ?? num(pick(r, ID)),
    reference: str(pick(r, REFERENCE)) ?? "",
    stars: stars(pick(r, STARS)) || "",
    driver: str(pick(r, DRIVER)) ?? "",
    vendor: str(pick(r, VENDOR)) ?? "",
    comment: str(pick(r, COMMENT)) ?? "",
    tags: tagWords(r),
    ratedAt: str(pick(r, RATED_AT)),
    visibility: visibility(r),
  }));
  return { rows, unread };
}

/** The vendor's list, newest first, with only what is there for each rating. */
export function vendorRatings(data: unknown) {
  const { list, unread } = listOf(data);
  const rows = [...list].sort(newest).map((r) => ({
    reference: "",
    data: Object.fromEntries(
      Object.entries({
        stars: stars(pick(r, STARS)) ? `${stars(pick(r, STARS))} of 5` : "",
        comment: str(pick(r, COMMENT)),
        tags: tagWords(r),
        ratedAt: str(pick(r, RATED_AT)),
        driver: str(pick(r, DRIVER)),
      }).filter(([, v]) => v),
    ) as Row,
  }));
  return { rows, unread };
}
