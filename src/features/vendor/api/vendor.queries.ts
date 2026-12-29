// Every vendor portal query, defined once.
import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { getVendorProfile, listVendorCities, listVendorVehicleCategories } from "./vendor.service";

export const vendorQueries = {
  profile: () =>
    queryOptions({
      queryKey: queryKeys.vendor.profile(),
      queryFn: ({ signal }) => getVendorProfile(signal),
    }),

  cities: () =>
    queryOptions({
      queryKey: queryKeys.vendor.cities(),
      queryFn: ({ signal }) => listVendorCities(signal),
    }),

  vehicleCategories: () =>
    queryOptions({
      queryKey: queryKeys.vendor.vehicleCategories(),
      queryFn: ({ signal }) => listVendorVehicleCategories(signal),
    }),
};
