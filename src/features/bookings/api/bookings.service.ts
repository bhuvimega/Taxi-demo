// BROWSER service: the only place that knows how to call the booking endpoints. Calls the GoCabxi API directly
// with the customer's token.
// Returns the API's raw answers. Hooks shape them for screens (see bookings.queries.ts).
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";
import type { CheckCouponsInput, CreateBookingInput, TripFilter } from "../types/booking.types";
import type { RescheduleBody, RescheduleTimes } from "../schemas/reschedule.schema";

const E = GOCABXI_API.bookings;

export const listBookings = (filter: TripFilter, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.list, { query: { filter }, signal });

export const getBooking = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.one(reference), { signal });

/** The coupons on offer: public. */
export const listCouponOffers = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.coupons.offers, { scope: "none", signal });

export const checkCoupons = (input: CheckCouponsInput) =>
  gocabxi.post<unknown>(GOCABXI_API.coupons.check, input);

/**
 * One unique `idempotencyKey` per booking attempt: if the customer double-clicks or retries,
 * the API returns the SAME booking instead of creating a second one.
 */
export const createBooking = (input: CreateBookingInput, idempotencyKey: string) =>
  gocabxi.post<unknown>(E.create, input, { headers: { "Idempotency-Key": idempotencyKey } });

/** Only the fields that changed; an empty passengerEmail removes it. */
export const editBooking = (reference: string, changes: Record<string, string>) =>
  gocabxi.patch<unknown>(E.one(reference), changes);

/** What a reschedule would do. `staff` = the admin's endpoint, with the admin's token. */
export const getReschedule = (reference: string, times: RescheduleTimes, staff: boolean, signal?: AbortSignal) =>
  gocabxi.get<unknown>(staff ? GOCABXI_API.admin.reschedule(reference) : E.reschedule(reference), {
    scope: staff ? "admin" : "customer",
    query: times,
    signal,
  });

export const rescheduleBooking = (reference: string, body: RescheduleBody) =>
  gocabxi.post<unknown>(E.reschedule(reference), body);

export const listChanges = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.changes(reference), { signal });

export const getTracking = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.tracking(reference), { signal });

export const getFinalFare = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.finalFare(reference), { signal });

export const listPayments = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.payments(reference), { signal });

export const getCancellationCharge = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.cancellation(reference), { signal });

export const getInvoice = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(E.invoice(reference), { signal });

/** The printable pages, fetched with the customer's token (the token is never put in an address). */
export const getInvoiceHtml = (reference: string) => gocabxi.get<Blob>(E.invoiceHtml(reference), { responseType: "blob" });
export const getCreditNoteHtml = (reference: string, number: string) =>
  gocabxi.get<Blob>(E.creditNoteHtml(reference, number), { responseType: "blob" });

export const listCancellationPolicies = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.cancellationPolicies, { signal });

export const cancelBooking = (reference: string, reason?: string) =>
  gocabxi.post<unknown>(E.cancel(reference), reason?.trim() ? { reason: reason.trim() } : {});

export const getRatingOptions = (signal?: AbortSignal) => gocabxi.get<unknown>(GOCABXI_API.ratingOptions, { signal });

export const getRating = (reference: string, signal?: AbortSignal) => gocabxi.get<unknown>(GOCABXI_API.bookings.rating(reference), { signal });

export const saveRating = (reference: string, body: unknown) => gocabxi.put<unknown>(GOCABXI_API.bookings.rating(reference), body);
