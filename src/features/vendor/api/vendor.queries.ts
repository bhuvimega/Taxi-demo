// Every vendor portal query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import {
  createVendorDriver,
  createVendorVehicle,
  deactivateVendorDriver,
  deactivateVendorVehicle,
  getVendorDriver,
  getVendorProfile,
  getVendorVehicle,
  linkVendorDriverVehicle,
  listVendorCities,
  listVendorDrivers,
  listVendorVehicleCategories,
  listVendorVehicles,
  submitVendorProfile,
  unlinkVendorDriverVehicle,
  updateVendorDriver,
  updateVendorProfile,
  updateVendorVehicle,
} from "./vendor.service";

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

  vehicles: () =>
    queryOptions({
      queryKey: queryKeys.vendor.vehicles(),
      queryFn: ({ signal }) => listVendorVehicles(signal),
    }),

  vehicle: (id: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.vehicle(id),
      queryFn: ({ signal }) => getVendorVehicle(id, signal),
    }),

  drivers: () =>
    queryOptions({
      queryKey: queryKeys.vendor.drivers(),
      queryFn: ({ signal }) => listVendorDrivers(signal),
    }),

  driver: (id: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.driver(id),
      queryFn: ({ signal }) => getVendorDriver(id, signal),
    }),
};

export const vendorMutations = {
  /** Edit the vendor's own details, then load them again. */
  update: () =>
    mutationOptions({
      mutationFn: (body: unknown) => updateVendorProfile(body),
      meta: { invalidates: [queryKeys.vendor.profile()] },
    }),

  /** Send the details for review, then load them again (the status changes). */
  submit: () =>
    mutationOptions({
      mutationFn: () => submitVendorProfile(),
      meta: { invalidates: [queryKeys.vendor.profile()] },
    }),

  /** Add, edit and deactivate a vehicle, then load the vehicles again. */
  createVehicle: () =>
    mutationOptions({
      mutationFn: (body: unknown) => createVendorVehicle(body),
      meta: { invalidates: [queryKeys.vendor.vehicles()] },
    }),

  updateVehicle: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => updateVendorVehicle(id, body),
      meta: { invalidates: [queryKeys.vendor.vehicles()] },
    }),

  deactivateVehicle: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => deactivateVendorVehicle(id, body),
      meta: { invalidates: [queryKeys.vendor.vehicles()] },
    }),

  /** Add, edit and deactivate a driver, and link or unlink vehicles, then load the drivers again. */
  createDriver: () =>
    mutationOptions({
      mutationFn: (body: unknown) => createVendorDriver(body),
      meta: { invalidates: [queryKeys.vendor.drivers()] },
    }),

  updateDriver: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => updateVendorDriver(id, body),
      meta: { invalidates: [queryKeys.vendor.drivers()] },
    }),

  deactivateDriver: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => deactivateVendorDriver(id, body),
      meta: { invalidates: [queryKeys.vendor.drivers()] },
    }),

  linkVehicle: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => linkVendorDriverVehicle(id, body),
      meta: { invalidates: [queryKeys.vendor.drivers()] },
    }),

  unlinkVehicle: (id: string) =>
    mutationOptions({
      mutationFn: (vehicleId: string) => unlinkVendorDriverVehicle(id, vehicleId),
      meta: { invalidates: [queryKeys.vendor.drivers()] },
    }),
};
