// Every driver portal query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { driverVerifyOtp, getDriverProfile, getDriverTrip, listDriverTrips, postDriverLocation, postDriverTrip, type TripAction } from "./driver.service";
import type { LocationPoint } from "../utils/location";

export const driverQueries = {
  profile: () =>
    queryOptions({
      queryKey: queryKeys.driver.profile(),
      queryFn: ({ signal }) => getDriverProfile(signal),
    }),

  trips: () =>
    queryOptions({
      queryKey: queryKeys.driver.trips(),
      queryFn: ({ signal }) => listDriverTrips(signal),
    }),

  trip: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.driver.trip(reference),
      queryFn: ({ signal }) => getDriverTrip(reference, signal),
    }),
};

export const driverMutations = {
  /** A new login changes whose profile this is. */
  verifyOtp: () => mutationOptions({ mutationFn: driverVerifyOtp, meta: { invalidates: [queryKeys.driver.all] } }),

  /** One step of a trip, then the list and the trip are loaded again. Nothing sent is kept (the start code). */
  tripStep: (reference: string) =>
    mutationOptions({
      mutationFn: ({ action, body }: { action: TripAction; body?: unknown }) => postDriverTrip(reference, action, body),
      meta: { invalidates: [queryKeys.driver.trips()] },
      gcTime: 0,
    }),

  /** Sent in the background: nothing is reloaded. Without a network it fails at once, and the points are kept. */
  location: () =>
    mutationOptions({
      mutationFn: ({ reference, points }: { reference: string; points: LocationPoint[] }) => postDriverLocation(reference, points),
      networkMode: "always",
      gcTime: 0,
    }),
};
