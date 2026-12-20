// Reads one entry of `options` from POST /api/v1/quotes.
// The API docs do not describe these fields, so each value is looked up under several likely names.
// Anything not found shows as "-" on the card, and the raw option is available under "Raw data".
// Once you see the real field names, keep only the right ones in each list below.

import { get, isObj, num, pick, str } from "@/shared/utils/pick";
export { rupees } from "@/shared/utils/format-currency";

/** One line of the fare ("Base Fare", "Distance Charge"). The tax line is left out: tax is shown on its own. */
export type FareLine = { label: string; amount: number };

export type QuoteOption = {
  vehicleCategoryId: string | null;
  name: string;
  examples: string | null;
  seats: number | null;
  total: number | null; // what the customer pays
  fare: number | null; // before tax
  tax: number | null;
  includedKm: number | null;
  extraKmRate: number | null;
  lines: FareLine[];
  discount: number | null;
  gstPercent: number | null;
  driverAllowance: { mode: string; perDay: number | null } | null; // "included", "excluded", ...
  toll: string | null; // "included" or "excluded"
  parking: string | null;
  permit: string | null;
  nightChargeApplied: boolean;
  waiting: { amount: number | null } | null; // null when the quote has no waiting charge
  raw: unknown;
};

function readLines(o: unknown): FareLine[] {
  const list = get(o, "fare.lines");
  if (!Array.isArray(list)) return [];
  return list.flatMap((l) => {
    const label = str(pick(l, ["label", "name", "code"]));
    const amount = num(get(l, "amount"));
    return label && amount !== null && get(l, "code") !== "tax" ? [{ label, amount }] : [];
  });
}

function readDriverAllowance(o: unknown): QuoteOption["driverAllowance"] {
  const d = get(o, "fare.details.driverAllowance");
  if (typeof d === "string" && d) return { mode: d, perDay: null };
  const mode = str(get(d, "mode"));
  return mode ? { mode, perDay: num(get(d, "perDay")) } : null;
}

/** "waiting" is null in the quotes seen so far. When it is set, show its amount only if it is a plain number. */
function readWaiting(o: unknown): QuoteOption["waiting"] {
  const w = get(o, "fare.details.waiting");
  if (w === null || w === undefined || w === false) return null;
  return { amount: num(isObj(w) ? get(w, "amount") : w) };
}

export function normalizeOption(o: unknown, index: number): QuoteOption {
  return {
    vehicleCategoryId: str(pick(o, ["vehicleCategoryId", "vehicleCategory.id", "vehicle.id", "categoryId", "id"])),
    name:
      str(pick(o, ["vehicleCategory.name", "vehicleCategoryName", "vehicle.name", "categoryName", "name"])) ??
      `Option ${index + 1}`,
    examples: str(pick(o, ["vehicleCategory.examples", "examples", "vehicle.examples"])),
    seats: num(pick(o, ["vehicleCategory.seatingCapacity", "seatingCapacity", "seats", "vehicle.seatingCapacity"])),
    total: num(
      pick(o, ["total", "totalFare", "totalAmount", "fare.total", "breakdown.total", "price.total", "amount", "grandTotal"]),
    ),
    fare: num(pick(o, ["subtotal", "baseFare", "fare.subtotal", "fare.base", "breakdown.subtotal", "fare", "price.base"])),
    tax: num(pick(o, ["gst", "gstAmount", "tax", "taxes", "fare.gst", "fare.tax", "breakdown.gst", "price.tax"])),
    includedKm: num(pick(o, ["includedKm", "kmIncluded", "fare.includedKm", "fare.details.includedKm", "breakdown.includedKm"])),
    extraKmRate: num(pick(o, ["extraKmRate", "perKmRate", "fare.extraKmRate", "fare.details.extraKmRate", "breakdown.extraKmRate"])),
    lines: readLines(o),
    discount: num(get(o, "fare.discount")),
    gstPercent: num(get(o, "fare.gstRatePercent")),
    driverAllowance: readDriverAllowance(o),
    toll: str(get(o, "fare.details.toll")),
    parking: str(get(o, "fare.details.parking")),
    permit: str(get(o, "fare.details.permit")),
    nightChargeApplied: get(o, "fare.details.nightChargeApplied") === true,
    waiting: readWaiting(o),
    raw: o,
  };
}

/** The trip part of a quote (POST /quotes or GET /quotes/{id}): where, when and how many. */
export type QuoteTrip = {
  serviceType: string | null; // "one_way", "round_trip", "airport"
  pickup: string | null;
  drop: string | null;
  pickupAt: string | null;
  returnAt: string | null;
  passengers: number | null;
  distanceKm: number | null;
};

export const readTrip = (quote: unknown): QuoteTrip => ({
  serviceType: str(get(quote, "serviceType")),
  pickup: str(get(quote, "pickup.address")),
  drop: str(get(quote, "drop.address")),
  pickupAt: str(get(quote, "pickupAt")),
  returnAt: str(get(quote, "returnAt")),
  passengers: num(get(quote, "passengers")),
  distanceKm: num(get(quote, "distanceKm")),
});

/** The quote's id (POST /quotes answer). */
export const readQuoteId = (quote: unknown) => str(pick(quote, ["id", "quoteId"]));

export function readOptions(quote: unknown): QuoteOption[] {
  const list = get(quote, "options");
  return Array.isArray(list) ? list.map((o, i) => normalizeOption(o, i)) : [];
}
