"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { bookingMutations, bookingQueries } from "../api/bookings.queries";
import type { TripFilter } from "../types/booking.types";
import type { RescheduleTimes } from "../schemas/reschedule.schema";
import { isLiveTrip } from "../utils/read-booking";
import { TRACKED } from "@/features/tracking/utils/live";

/** How often a live trip is asked for again. */
const TRIP_REFRESH_MS = 45_000;
/** How often the car's location is asked for. */
const TRACKING_REFRESH_MS = 30_000;

export const useBookings = (filter: TripFilter) => useQuery(bookingQueries.list(filter));
export const useBooking = (reference: string) => useQuery(bookingQueries.detail(reference));
/** The trip page's booking. The query library pauses the interval while the tab is hidden. */
export const useTripBooking = (reference: string) =>
  useQuery({ ...bookingQueries.detail(reference), refetchInterval: (query) => (isLiveTrip(query.state.data) ? TRIP_REFRESH_MS : false) });
/** Refreshed while the tab is visible, until the answer says the trip is over. */
export const useTripTracking = (reference: string) =>
  useQuery({ ...bookingQueries.tracking(reference), refetchInterval: (query) => (query.state.data && !TRACKED.includes(query.state.data.tripStatus) ? false : TRACKING_REFRESH_MS) });
export const useCancellationCharge = (reference: string, enabled: boolean) => useQuery({ ...bookingQueries.cancellation(reference), enabled });
export const useInvoice = (reference: string, enabled: boolean) => useQuery({ ...bookingQueries.invoice(reference), enabled });
export const useFinalFare = (reference: string) => useQuery(bookingQueries.finalFare(reference));
export const usePayments = (reference: string) => useQuery(bookingQueries.payments(reference));
export const useChanges = (reference: string) => useQuery(bookingQueries.changes(reference));
export const useReschedulePreview = (reference: string, times: RescheduleTimes | null, staff: boolean) =>
  useQuery({ ...bookingQueries.reschedule(reference, times, staff), enabled: times !== null });
export const useEditBooking = (reference: string) => useMutation(bookingMutations.edit(reference));
export const useRescheduleBooking = (reference: string) => useMutation(bookingMutations.reschedule(reference));
export const useCancellationPolicies = () => useQuery(bookingQueries.policies());
export const useRating = (reference: string) => useQuery(bookingQueries.rating(reference));
export const useRatingOptions = () => useQuery(bookingQueries.ratingOptions());
export const useSaveRating = (reference: string) => useMutation(bookingMutations.saveRating(reference));
export const useCouponOffers = () => useQuery(bookingQueries.offers());
export const useCheckCoupon = () => useMutation(bookingMutations.checkCoupons());
export const useCreateBooking = () => useMutation(bookingMutations.create());
export const useCancelBooking = (reference: string) => useMutation(bookingMutations.cancel(reference));
