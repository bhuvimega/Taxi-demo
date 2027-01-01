import type { ReactNode } from "react";
import { RecordView } from "@/features/admin/components/RecordView";
import { pretty } from "@/features/admin/utils/rows";
import { FareLines, Inclusions } from "@/features/quotes/components/FareDetails";
import { normalizeOption } from "@/features/quotes/utils/read-options";
import { formatWhen } from "@/shared/utils/format-date";
import { get, isObj, num, str } from "@/shared/utils/pick";
import { statusText } from "../utils/read-booking";

// The API docs do not show the booking answer, so each value is looked up under its likely names (see shared/utils/pick.ts).
// A field that is not there is left out (never "-"). Ids, coordinates and image links are never shown.
// What is not used here is listed under "More details", so nothing readable the API sends is hidden.

/** Read by normalizeOption (the fare and the vehicle), so they are not repeated under "More details". */
const OPTION_USED = [
  "vehicleCategory.name", "vehicleCategoryName", "vehicle.name", "vehicle.examples", "vehicleCategory.examples", "examples",
  "total", "totalAmount", "fare.total", "fare.subtotal", "fare.gst", "fare.tax", "subtotal", "gst", "tax",
  "includedKm", "extraKmRate", "fare.lines", "fare.discount", "fare.gstRatePercent",
  "fare.details.includedKm", "fare.details.extraKmRate", "fare.details.driverAllowance", "fare.details.toll",
  "fare.details.parking", "fare.details.permit", "fare.details.nightChargeApplied", "fare.details.waiting",
];

/** Field names that are plumbing: ids, coordinates, image links. */
const INTERNAL_NAME = /^(id|lat|lng|lon|latitude|longitude)$/i;
const INTERNAL_SUFFIX = /(Id|_id|Url|_url)$/;
/** The start code has its own card on the trip page and is never listed. */
const SECRET = /otp$/i;

type Line = { label: string; value: ReactNode; strong?: boolean };

/** One card: a title and "label ... value" lines (or your own content). Short values sit at the right, long text (addresses) underneath. */
function Section({ title, lines, children }: { title: string; lines?: Line[]; children?: ReactNode }) {
  return (
    <section className="panel min-w-0 p-4 sm:p-6 max-md:shadow-sm">
      <h2 className="mb-1 font-semibold">{title}</h2>
      {lines && (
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
      )}
      {children}
    </section>
  );
}

/** What is left of the answer after the used fields, ids and empty values are taken out. */
function leftover(v: unknown, path: string, used: Set<string>): unknown {
  if (used.has(path)) return undefined;
  if (Array.isArray(v)) {
    const items = v.map((x) => leftover(x, path, used)).filter((x) => x !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (isObj(v)) {
    const entries = Object.entries(v)
      .filter(([k]) => !INTERNAL_NAME.test(k) && !INTERNAL_SUFFIX.test(k) && !SECRET.test(k))
      .map(([k, x]) => [k, leftover(x, path ? `${path}.${k}` : k, used)] as const)
      .filter(([, x]) => x !== undefined);
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  }
  return v === null || v === "" ? undefined : v;
}

/** One booking as friendly sections: trip, vehicle, passenger, fare and booking info. Dates, money and status are formatted, never raw JSON. */
export function BookingInfo({ data, quoted }: { data: unknown; quoted?: boolean }) {
  const used = new Set<string>(OPTION_USED);
  /** The first value found under these names. */
  const find = (paths: string[]) => {
    for (const p of paths) {
      const v = get(data, p);
      if (v !== undefined && v !== null && v !== "" && !isObj(v) && !Array.isArray(v)) {
        used.add(p);
        return v;
      }
    }
    return undefined;
  };
  /** A line only when there is a value. */
  const row = (label: string, value: ReactNode): Line[] => (value === undefined || value === null || value === false || value === "" ? [] : [{ label, value }]);
  const when = (v: unknown) => (typeof v === "string" ? formatWhen(v) : undefined);
  const unit = (v: unknown, suffix: string) => (num(v) === null ? undefined : `${num(v)} ${suffix}`);

  const status = str(find(["status", "bookingStatus"]));
  const cancelledAt = when(find(["cancelledAt", "canceledAt", "cancellation.cancelledAt"]));
  const cancelReason = str(find(["cancelReason", "cancellationReason", "cancelledReason", "cancellation.reason"]));

  const serviceType = str(find(["serviceType", "service.type", "tripType"]));
  const trip: Line[] = [
    ...row("Trip type", serviceType && pretty(serviceType)),
    ...row("Pickup", str(find(["pickup.address", "pickupAddress", "pickupLocation", "pickup.name", "from"]))),
    ...row("Drop", str(find(["drop.address", "dropAddress", "dropLocation", "drop.name", "to"]))),
    ...row("Pickup time", when(find(["pickupAt", "pickup.at", "pickupTime", "startAt"]))),
    ...row("Return time", when(find(["returnAt", "return.at", "returnTime"]))),
    ...row("Distance", unit(find(["distanceKm", "estimatedDistanceKm", "distance.km", "distance"]), "km")),
    ...row("Hours", unit(find(["hours", "rentalHours", "packageHours"]), "hours")),
    ...row("Passengers", num(find(["passengers", "passengerCount", "numberOfPassengers"]))),
    ...row("Special notes", str(find(["specialNotes", "notes", "instructions"]))),
  ];

  const option = normalizeOption(data, 0);
  const seats = num(find(["vehicleCategory.seatingCapacity", "vehicle.seatingCapacity", "seatingCapacity", "seats"]));
  const luggage = num(find(["vehicleCategory.luggageCapacity", "vehicle.luggageCapacity", "luggageCapacity"]));
  const hasAc = find(["vehicleCategory.hasAc", "vehicle.hasAc", "hasAc"]);
  const fuel = str(find(["vehicleCategory.fuelType", "vehicle.fuelType", "fuelType"]));
  const examples = str(find(["vehicleCategory.examples", "vehicle.examples", "examples"]));
  const vehicle: Line[] = [
    ...row("Vehicle", str(find(["vehicleCategory.name", "vehicleCategoryName", "vehicle.name", "vehicle"]))),
    ...row("Seats", seats !== null && `${seats} seats`),
    ...row("Luggage", luggage !== null && `${luggage} ${luggage === 1 ? "bag" : "bags"}`),
    ...row("Air conditioning", typeof hasAc === "boolean" && (hasAc ? "AC" : "Non-AC")),
    ...row("Fuel", fuel && pretty(fuel)),
    ...row("Example cars", examples && `${examples} or similar`),
  ];

  const passenger: Line[] = [
    ...row("Name", str(find(["passengerName", "passenger.name", "passenger.fullName", "customer.fullName", "customer.name"]))),
    ...row("Mobile", str(find(["passengerMobile", "passenger.mobile", "passenger.phone", "customer.mobile", "mobile"]))),
    ...row("Email", str(find(["passengerEmail", "passenger.email", "customer.email", "email"]))),
  ];

  const driverMobile = str(find(["assignment.driver.mobile"]));
  const driver: Line[] = [
    ...row("Name", str(find(["assignment.driver.name"]))),
    ...row("Mobile", driverMobile && <a href={`tel:${driverMobile}`} className="link-body inline-flex min-h-11 items-center underline">{driverMobile}</a>),
    ...row("Car", [str(find(["assignment.vehicle.make"])), str(find(["assignment.vehicle.model"]))].filter(Boolean).join(" ")),
    ...row("Colour", str(find(["assignment.vehicle.color"]))),
    ...row("Registration", str(find(["assignment.vehicle.registrationNumber"]))),
  ];

  const reference = str(find(["reference", "bookingReference", "code"]));
  const paymentStatus = str(find(["paymentStatus", "payment.status"]));
  const info: Line[] = [
    ...row("Reference", reference && <span className="font-mono">{reference}</span>),
    ...row("Booked on", when(find(["createdAt", "bookedAt", "created_at"]))),
    ...row("Status", status && statusText(status)),
    ...row("Payment", paymentStatus && pretty(paymentStatus)),
  ];

  const hasFare = option.lines.length > 0 || (option.total ?? option.fare) !== null;
  const rest = leftover(data, "", used);

  return (
    <div className="space-y-5">
      {status === "cancelled" && (
        <p role="status" className="panel p-4 text-sm text-muted-foreground max-md:shadow-sm">
          This booking was cancelled{cancelledAt ? <> on <strong className="text-foreground">{cancelledAt}</strong></> : ""}.
          {cancelReason && <> Reason: <strong className="text-foreground">{cancelReason}</strong></>}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        {driver.length > 0 && <Section title="Your driver" lines={driver} />}
        {trip.length > 0 && <Section title="Trip" lines={trip} />}
        {vehicle.length > 0 && <Section title="Vehicle" lines={vehicle} />}
        {passenger.length > 0 && <Section title="Passenger" lines={passenger} />}
        {hasFare && (
          <Section title={quoted ? "Quoted fare" : "Fare"}>
            <div className="mt-1">
              <FareLines option={option} />
            </div>
            {(option.includedKm ?? 0) > 0 && <p className="mt-2 text-sm text-muted-foreground">Includes {option.includedKm} km.</p>}
            <div className="mt-3">
              <Inclusions option={option} />
            </div>
          </Section>
        )}
        {info.length > 0 && <Section title="Booking info" lines={info} />}
      </div>

      {rest !== undefined && (
        <details className="panel group p-4 sm:p-6 max-md:shadow-sm">
          <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center font-semibold [&::-webkit-details-marker]:hidden">More details</summary>
          <div className="mt-3">
            <RecordView data={rest} />
          </div>
        </details>
      )}
    </div>
  );
}
