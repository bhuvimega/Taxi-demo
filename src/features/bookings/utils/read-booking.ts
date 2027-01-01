// features/bookings/utils/read-booking.ts: reads a booking / quote / payment answer from the real API.
import { isObj, num, pick, str, get } from "@/shared/utils/pick";
import { isApiError } from "@/shared/api/api-error";
import { humanize } from "@/shared/utils/format-text";
import { BOOKING_STATUSES } from "@/config/statuses";
export { rupees } from "@/shared/utils/format-currency";
export { formatWhen } from "@/shared/utils/format-date";

export type LiveBooking = {
  reference: string | null;
  status: string | null;
  serviceType: string | null;
  pickupAt: string | null;
  from: string | null;
  to: string | null;
  vehicle: string | null;
  total: number | null;
  /** The total after the trip, when the answer carries it. NOT CONFIRMED that the trips list does. */
  finalTotal: number | null;
  raw: unknown;
};

export function readBooking(o: unknown): LiveBooking {
  return {
    reference: str(pick(o, ["reference", "bookingReference", "code"])),
    status: str(pick(o, ["status", "bookingStatus"])),
    serviceType: str(pick(o, ["serviceType", "service.type", "tripType"])),
    pickupAt: str(pick(o, ["pickupAt", "pickup.at", "pickupTime", "startAt"])),
    from: str(pick(o, ["pickup.address", "pickupAddress", "pickupLocation", "from", "pickup.name"])),
    to: str(pick(o, ["drop.address", "dropAddress", "dropLocation", "to", "drop.name"])),
    vehicle: str(pick(o, ["vehicleCategory.name", "vehicleCategoryName", "vehicle.name", "vehicle"])),
    total: num(pick(o, ["totalAmount", "total", "fare.total", "amount", "pricing.total", "price.total"])),
    finalTotal: num(pick(o, ["finalFare.total", "finalFare.totalAmount", "finalTotal", "finalAmount", "finalFare"])),
    raw: o,
  };
}

/** A list answer may be an array or an object holding the array. */
export function readList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (isObj(data)) for (const k of ["items", "data", "results", "bookings"]) if (Array.isArray(data[k])) return data[k] as unknown[];
  return [];
}

export const hasValue = (o: unknown, path: string) => get(o, path) !== undefined;

const LABELS: Record<string, string> = {
  pending_payment: "Payment pending",
  payment_confirmed: "Payment received",
  confirmed: "Confirmed",
  vendor_offered: "Finding your service provider...",
  vendor_accepted: "Service provider accepted",
  driver_assigned: "Driver assigned",
  driver_reached: "Driver has arrived",
  trip_started: "Trip in progress",
  trip_completed: "Trip completed",
  invoice_generated: "Trip completed",
  settled: "Trip completed",
  cancelled: "Cancelled",
};
export const statusText = (s: string | null) => (s ? (LABELS[s] ?? humanize(s)) : "-");
export const canPay = (s: string | null) => s === "pending_payment";
/** The trip is over, so there is a final fare. */
export const isCompleted = (s: string | null) =>
  s !== null && ["trip_completed", "invoice_generated", "settled"].includes(s);
/**
 * Paid = any known status after "pending_payment" except "cancelled". A paid booking goes pending_payment ->
 * payment_confirmed -> confirmed in one step, so "confirmed" or any later status means the payment succeeded.
 * "pending_payment", "cancelled" and unknown statuses are never paid.
 */
export const isPaidStatus = (s: string | null | undefined) =>
  s != null && (BOOKING_STATUSES as readonly string[]).includes(s) && s !== "pending_payment" && s !== "cancelled";

/** Paid, and waiting for a driver to be assigned. */
const AWAITING_DRIVER = ["payment_confirmed", "confirmed", "vendor_offered", "vendor_accepted"];
/** A driver is awaited, or assigned and the trip is not over: the trip page keeps asking for news. */
export const isLiveTrip = (data: unknown) => {
  const { status } = readBooking(data);
  if (status === "pending_payment" || status === "cancelled" || isCompleted(status)) return false;
  return AWAITING_DRIVER.includes(status ?? "") || isObj(get(data, "assignment"));
};

/** Messages for the `code` the API puts in an error body. */
const CODE_MESSAGES: Record<string, string> = {
  PICKUP_TIME_PASSED: "The pickup time has already passed. Please search again and choose a later time.",
  BOOKING_NOT_AWAITING_PAYMENT: "This booking is no longer waiting for payment. Check My Trips for its status.",
  NOTHING_DUE: "There is nothing left to pay for this booking.",
  PAYMENT_NOT_VERIFIED: "We could not verify your payment. If money was taken, please do not pay again. Check My Trips in a few minutes, or contact support.",
  BILLED_TO_COMPANY: "This booking is billed to your company, so you do not need to pay for it here.",
  QUOTE_EXPIRED: "This price has expired. Please search again to get a new price.",
  QUOTE_NOT_FOUND: "This price is no longer available. Please search again to get a new price.",
  PAYMENTS_UNAVAILABLE: "Online payment is unavailable right now. Your booking is saved. You can pay later from My Trips.",
};
export const errorCode = (e: unknown) => (isApiError(e) ? str(get(e.data, "code")) : null);
/** The friendly message for the error's code, or null (then the caller keeps its own message). */
export const codeMessage = (e: unknown) => CODE_MESSAGES[errorCode(e) ?? ""] ?? null;
export const canCancel = (s: string | null) =>
  s !== null && !["trip_started", "trip_completed", "invoice_generated", "settled", "cancelled"].includes(s);
