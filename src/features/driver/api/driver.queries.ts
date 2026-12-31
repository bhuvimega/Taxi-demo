// Every driver portal query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { driverVerifyOtp, getDriverProfile } from "./driver.service";

export const driverQueries = {
  profile: () =>
    queryOptions({
      queryKey: queryKeys.driver.profile(),
      queryFn: ({ signal }) => getDriverProfile(signal),
    }),
};

export const driverMutations = {
  /** A new login changes whose profile this is. */
  verifyOtp: () => mutationOptions({ mutationFn: driverVerifyOtp, meta: { invalidates: [queryKeys.driver.all] } }),
};
