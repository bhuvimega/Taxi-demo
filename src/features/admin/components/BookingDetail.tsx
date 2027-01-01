import type { ReactNode } from "react";
import { Chip } from "@/components/common/Chip";
import { pretty } from "@/features/admin/utils/rows";
import { rupees, rupeesExact } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { labelFromKey } from "@/shared/utils/format-text";
import { cell } from "@/shared/utils/format-value";
import { get, isObj, num, str } from "@/shared/utils/pick";
import { statusTone } from "./DataTable";
import { RecordView } from "./RecordView";

// The API docs do not show the booking answer, so each value is looked up under its likely names (see shared/utils/pick.ts).
// Fields not used here are listed under "More details", so nothing the API sends is hidden.
const FARE = ["fare", "fareBreakdown", "pricing", "breakdown", "price"];
const FARE_LINES = ["lines", "items", "charges", "components", "breakdown"];
const FARE_NAMED = {
  subtotal: ["subtotal", "subTotal"],
  discount: ["discount", "discountAmount", "couponDiscount"],
  gst: ["gst", "gstAmount", "tax", "taxes"],
  total: ["total", "totalAmount", "grandTotal"],
};
/** "Taxes", "Tax amount" or "GST (5%)": the lines that may say the GST twice. */
const TAX_LABEL = /^(tax(es)?|gst)\b/i;
/** A number under one of these names is a count or a rate, not rupees. */
const NOT_MONEY = /km|hour|rate|percent|distance|seat|count|quantity|id$/i;

type Line = { label: string; value: ReactNode; strong?: boolean };

const text = (v: unknown) => (v === undefined ? "-" : cell(v));
const unit = (v: unknown, suffix: string) => (num(v) === null ? text(v) : `${num(v)} ${suffix}`);
const when = (v: unknown) => formatWhen(typeof v === "string" ? v : null);

/** One card: a title and "label ... value" lines. Short values sit at the right, long text (addresses) underneath. */
function Section({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section className="panel min-w-0 p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">{title}</h2>
      <dl>
        {lines.map(({ label, value, strong }) => {
          const long = typeof value === "string" && value.length > 28;
          return (
            <div
              key={label}
              className={`flex gap-x-6 gap-y-0.5 border-b py-3 text-sm last:border-b-0 ${long ? "flex-col" : "items-start justify-between"}`}
            >
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className={`min-w-0 break-words [overflow-wrap:anywhere] ${long ? "" : "text-right"} ${strong ? "text-base font-bold" : "font-medium"}`}>
                {value}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/**
 * One booking as a summary and sections (trip, passenger, vehicle, fare). Dates, money and status are formatted, never raw JSON.
 * `finalTotal` is the final fare's total, already as text. With it the header shows that, and the booking's fare is the quote.
 */
export function BookingDetail({ data, finalTotal }: { data: unknown; finalTotal?: string }) {
  if (!isObj(data)) {
    return (
      <div className="panel p-4 sm:p-6">
        <RecordView data={data} />
      </div>
    );
  }

  const used = new Set<string>();
  /** The first value found under these names. The top-level field it came from counts as shown. */
  const find = (paths: string[], from: unknown = data) => {
    for (const p of paths) {
      const v = get(from, p);
      if (v !== undefined && v !== null && v !== "") {
        if (from === data) used.add(p.split(".")[0]);
        return v;
      }
    }
    return undefined;
  };

  const reference = str(find(["reference", "bookingReference", "code"]));
  const status = str(find(["status", "bookingStatus"]));

  // Fare: lines from a list or from plain amounts, then subtotal, discount, GST and total.
  const fareValue = find(FARE);
  const fare = isObj(fareValue) ? fareValue : null;
  const named = Object.fromEntries(
    Object.entries(FARE_NAMED).map(([k, paths]) => [k, num(find(paths, fare))]),
  ) as Record<keyof typeof FARE_NAMED, number | null>;
  const namedKeys = new Set(Object.values(FARE_NAMED).flat());
  const list = fare ? FARE_LINES.map((k) => fare[k]).find(Array.isArray) : undefined;
  const fareLines: Line[] = list
    ? list.filter(isObj).map((item, i) => ({
        label: str(find(["label", "name", "title", "description", "type"], item)) ?? `Charge ${i + 1}`,
        value: rupees(num(find(["amount", "value", "total", "price"], item))),
      }))
    : Object.entries(fare ?? {})
        .filter(([k, v]) => typeof v === "number" && !namedKeys.has(k))
        .map(([k, v]) => ({ label: labelFromKey(k), value: NOT_MONEY.test(k) ? cell(v) : rupees(v as number) }));

  // Looked up even when the fare object has a total, so a top-level total is not repeated under "More details".
  const topTotal = num(find(["totalAmount", "total", "fare.total", "pricing.total", "price.total", "amount", "grandTotal"]));
  const total = named.total ?? topTotal;

  const trip: Line[] = [
    { label: "Pickup address", value: text(find(["pickup.address", "pickupAddress", "pickupLocation", "pickup.name", "from"])) },
    { label: "Drop address", value: text(find(["drop.address", "dropAddress", "dropLocation", "drop.name", "to"])) },
    { label: "Pickup time", value: when(find(["pickupAt", "pickup.at", "pickupTime", "startAt"])) },
    { label: "Return time", value: when(find(["returnAt", "return.at", "returnTime"])) },
    { label: "Hours", value: unit(find(["hours", "rentalHours", "packageHours"]), "hours") },
    { label: "Distance", value: unit(find(["distanceKm", "estimatedDistanceKm", "distance.km", "distance"]), "km") },
  ];
  const passenger: Line[] = [
    { label: "Name", value: text(find(["passengerName", "passenger.name", "passenger.fullName", "customer.fullName", "customer.name"])) },
    { label: "Mobile", value: text(find(["passengerMobile", "passenger.mobile", "passenger.phone", "customer.mobile", "mobile"])) },
    { label: "Email", value: text(find(["passengerEmail", "passenger.email", "customer.email", "email"])) },
    { label: "Passengers", value: text(find(["passengers", "passengerCount", "numberOfPassengers"])) },
    { label: "Special notes", value: text(find(["specialNotes", "notes", "instructions"])) },
  ];
  const vehicleSeats = find(["vehicleCategory.seatingCapacity", "seatingCapacity", "seats", "vehicle.seatingCapacity"]);
  const vehicleExamples = find(["vehicleCategory.examples", "examples", "vehicle.examples"]);
  const vehicle: Line[] = [
    { label: "Category", value: text(find(["vehicleCategory.name", "vehicleCategoryName", "vehicle.name", "vehicle"])) },
    ...(vehicleSeats !== undefined ? [{ label: "Seats", value: text(vehicleSeats) }] : []),
    ...(vehicleExamples !== undefined ? [{ label: "Examples", value: text(vehicleExamples) }] : []),
  ];
  // Taxes and GST of the same amount are one charge: the GST line (or the first of them) stays.
  const gstText = rupees(named.gst);
  const charges = fareLines.filter(({ label, value }, i) => {
    if (!TAX_LABEL.test(label)) return true;
    if (named.gst !== null) return value !== gstText;
    return fareLines.findIndex((l) => TAX_LABEL.test(l.label) && l.value === value) === i;
  });
  const fareSection: Line[] = [
    ...charges,
    { label: "Subtotal", value: rupees(named.subtotal) },
    { label: "Discount", value: rupees(named.discount) },
    { label: "GST", value: rupees(named.gst) },
    { label: "Total", value: rupees(total), strong: true },
  ];

  const rest = Object.fromEntries(Object.entries(data).filter(([k]) => !used.has(k)));

  return (
    <div className="space-y-5">
      <div className="panel p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Reference</p>
            <p className="break-words font-mono text-lg font-bold">{reference ?? "-"}</p>
          </div>
          {status && <Chip tone={statusTone(status)}>{pretty(status)}</Chip>}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-4 border-t pt-3">
          <span className="text-sm text-muted-foreground">{finalTotal ? "Final fare" : "Total fare"}</span>
          <span className="text-2xl font-extrabold">{finalTotal ?? rupees(total)}</span>
        </div>
        {finalTotal && <p className="mt-1 text-right text-sm text-muted-foreground">Quoted: {rupeesExact(total)}</p>}
      </div>

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <Section title="Trip" lines={trip} />
        <Section title="Passenger" lines={passenger} />
        <Section title="Vehicle" lines={vehicle} />
        <Section title={finalTotal ? "Quoted fare" : "Fare"} lines={fareSection} />
      </div>

      {Object.keys(rest).length > 0 && (
        <div className="panel p-4 sm:p-6">
          <h2 className="mb-3 font-semibold">More details</h2>
          <RecordView data={rest} />
        </div>
      )}
    </div>
  );
}
