// BROWSER service: the only place that knows how to call the vendor portal. Calls the GoCabxi API directly with the
// token from the mobile OTP login (the default scope). The API decides whether that person is a vendor.
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";

export const getVendorProfile = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.profile, { signal });

/** Public lists, used to show names instead of the ids on the profile. */
export const listVendorCities = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.cities, { scope: "none", signal });

export const listVendorVehicleCategories = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vehicleCategories, { scope: "none", signal });
