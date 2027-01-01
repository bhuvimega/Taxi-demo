// Every booking query and mutation, defined once.
// Hooks use these; a server component can use the same options to prefetch (queryClient.prefetchQuery).
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { readBooking, readList } from "../utils/read-booking";
import { readCharge } from "../utils/cancellation";
import { readInvoice } from "../utils/read-invoice";
import { readChanges } from "../utils/reschedule";
import { readOffers } from "../utils/read-coupon";
import { readFinalFare, readPayments } from "../utils/read-final-fare";
import { readOptions, readRating } from "../utils/rating";
import { readTracking } from "@/features/tracking/utils/live";
import { isApiError } from "@/shared/api/api-error";
import type { CheckCouponsInput, CreateBookingInput, TripFilter } from "../types/booking.types";
import type { RescheduleBody, RescheduleTimes } from "../schemas/reschedule.schema";
import { cancelBooking, checkCoupons, createBooking, editBooking, getBooking, getCancellationCharge, getFinalFare, getInvoice, getReschedule, listBookings, listCancellationPolicies, listChanges, listCouponOffers, listPayments, rescheduleBooking, getRating, getRatingOptions, saveRating, getTracking } from "./bookings.service";

export const bookingQueries = {
  /** The customer's trips for one tab, already read into LiveBooking objects. */
  list: (filter: TripFilter) =>
    queryOptions({
      queryKey: queryKeys.bookings.list(filter),
      queryFn: ({ signal }) => listBookings(filter, signal),
      select: (data) => readList(data).map(readBooking),
    }),

  /** One booking, read into a LiveBooking (the API's answer stays in `.raw`). */
  detail: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.detail(reference),
      queryFn: ({ signal }) => getBooking(reference, signal),
      select: readBooking,
    }),

  /** What cancelling now would cost. Never kept, because it changes with the clock. */
  cancellation: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.cancellation(reference),
      queryFn: ({ signal }) => getCancellationCharge(reference, signal),
      select: readCharge,
      staleTime: 0,
      gcTime: 0,
    }),

  /** The booking's invoice, when there is one. */
  invoice: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.invoice(reference),
      queryFn: ({ signal }) => getInvoice(reference, signal),
      select: readInvoice,
    }),

  /** What moving the trip to these times would do. Never kept, because it changes with the clock. */
  reschedule: (reference: string, times: RescheduleTimes | null, staff: boolean) =>
    queryOptions({
      queryKey: queryKeys.bookings.reschedule(reference, times, staff),
      queryFn: ({ signal }) => getReschedule(reference, times!, staff, signal),
      staleTime: 0,
      gcTime: 0,
    }),

  /** The booking's history of changes, newest first. */
  changes: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.changes(reference),
      queryFn: ({ signal }) => listChanges(reference, signal),
      select: readChanges,
    }),

  /** Where the car is. An answer that cannot be read counts as a failure. */
  tracking: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.tracking(reference),
      queryFn: async ({ signal }) => readTracking(await getTracking(reference, signal)),
      staleTime: 0,
    }),

  /** The fare after the trip. Asked again on every visit, because a balance can be paid elsewhere. */
  finalFare: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.finalFare(reference),
      queryFn: ({ signal }) => getFinalFare(reference, signal),
      select: readFinalFare,
      staleTime: 0,
    }),

  /** The booking's payments, newest first. */
  payments: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.payments(reference),
      queryFn: ({ signal }) => listPayments(reference, signal),
      select: readPayments,
      staleTime: 0,
    }),

  /** The aspects and tags a rating can use. */
  ratingOptions: () =>
    queryOptions({
      queryKey: queryKeys.bookings.ratingOptions(),
      queryFn: ({ signal }) => getRatingOptions(signal),
      select: readOptions,
    }),

  /** The customer's rating of this trip; "not found" means there is none yet. */
  rating: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.bookings.rating(reference),
      queryFn: async ({ signal }) => {
        try {
          return (await getRating(reference, signal)) ?? null;
        } catch (e) {
          if (isApiError(e) && e.status === 404) return null;
          throw e;
        }
      },
      select: readRating,
      staleTime: 0,
    }),

  /** The coupons on offer. */
  offers: () =>
    queryOptions({
      queryKey: queryKeys.coupons.offers(),
      queryFn: ({ signal }) => listCouponOffers(signal),
      select: readOffers,
    }),

  /** The public cancellation policies, as the API sends them. */
  policies: () =>
    queryOptions({
      queryKey: queryKeys.cancellationPolicies.list(),
      queryFn: ({ signal }) => listCancellationPolicies(signal),
    }),
};

export const bookingMutations = {
  saveRating: (reference: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => saveRating(reference, body),
      meta: { invalidates: [queryKeys.bookings.rating(reference)] },
    }),

  create: () =>
    mutationOptions({
      mutationFn: ({ input, idempotencyKey }: { input: CreateBookingInput; idempotencyKey: string }) =>
        createBooking(input, idempotencyKey),
      meta: { invalidates: [queryKeys.bookings.lists()] },
    }),

  /** Asks whether a code can be used on a quote. Changes nothing. */
  checkCoupons: () =>
    mutationOptions({
      mutationFn: (input: CheckCouponsInput) => checkCoupons(input),
    }),

  edit: (reference: string) =>
    mutationOptions({
      mutationFn: (changes: Record<string, string>) => editBooking(reference, changes),
      meta: { invalidates: [queryKeys.bookings.lists(), queryKeys.bookings.details()] },
    }),

  reschedule: (reference: string) =>
    mutationOptions({
      mutationFn: (body: RescheduleBody) => rescheduleBooking(reference, body),
      meta: { invalidates: [queryKeys.bookings.lists(), queryKeys.bookings.details()] },
    }),

  cancel: (reference: string) =>
    mutationOptions({
      mutationFn: (reason?: string) => cancelBooking(reference, reason),
      meta: { invalidates: [queryKeys.bookings.all] },
    }),
};
