// Every driver portal query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { driverVerifyOtp, getDriverProfile, getDriverTrip, listDriverTrips } from "./driver.service";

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
};
