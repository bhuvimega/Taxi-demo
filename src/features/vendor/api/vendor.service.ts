// BROWSER service: the only place that knows how to call the vendor portal. Calls the GoCabxi API directly with the
// token from the mobile OTP login (the default scope). The API decides whether that person is a vendor.
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";

export const getVendorProfile = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.profile, { signal });

/** Only the changed fields (the mobile number cannot be changed). */
export const updateVendorProfile = (body: unknown) => gocabxi.patch<unknown>(GOCABXI_API.vendor.profile, body);

export const submitVendorProfile = () => gocabxi.post<unknown>(GOCABXI_API.vendor.submit);

export const listVendorVehicles = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.vehicles, { signal });

export const getVendorVehicle = (id: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.vehicle(id), { signal });

export const createVendorVehicle = (body: unknown) => gocabxi.post<unknown>(GOCABXI_API.vendor.vehicles, body);

export const updateVendorVehicle = (id: string, body: unknown) => gocabxi.patch<unknown>(GOCABXI_API.vendor.vehicle(id), body);

export const deactivateVendorVehicle = (id: string, body: unknown) => gocabxi.post<unknown>(GOCABXI_API.vendor.deactivateVehicle(id), body);

export const listVendorDrivers = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.drivers, { signal });

export const getVendorDriver = (id: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vendor.driver(id), { signal });

export const createVendorDriver = (body: unknown) => gocabxi.post<unknown>(GOCABXI_API.vendor.drivers, body);

export const updateVendorDriver = (id: string, body: unknown) => gocabxi.patch<unknown>(GOCABXI_API.vendor.driver(id), body);

export const deactivateVendorDriver = (id: string, body: unknown) => gocabxi.post<unknown>(GOCABXI_API.vendor.deactivateDriver(id), body);

export const linkVendorDriverVehicle = (id: string, body: unknown) => gocabxi.post<unknown>(GOCABXI_API.vendor.driverVehicles(id), body);

export const unlinkVendorDriverVehicle = (id: string, vehicleId: string) => gocabxi.delete<unknown>(GOCABXI_API.vendor.driverVehicle(id, vehicleId));


/** Public lists, used to show names instead of the ids on the profile. */
export const listVendorCities = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.cities, { scope: "none", signal });

export const listVendorVehicleCategories = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.vehicleCategories, { scope: "none", signal });
