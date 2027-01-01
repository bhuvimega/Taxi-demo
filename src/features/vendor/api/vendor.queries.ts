// Every vendor portal query and change, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { GOCABXI_API } from "@/shared/endpoints";
import {
  acceptVendorOffer,
  assignVendorOffer,
  createVendorDriver,
  createVendorVehicle,
  deactivateVendorDriver,
  deactivateVendorVehicle,
  getVendorDriver,
  getVendorLiveTrips,
  getVendorOffer,
  getVendorProfile,
  getVendorReport,
  getVendorSettlement,
  getVendorVehicle,
  linkVendorDriverVehicle,
  listVendorCities,
  listVendorDrivers,
  listVendorEarnings,
  listVendorOffers,
  listVendorRatings,
  listVendorSettlements,
  listVendorVehicleCategories,
  listVendorVehicles,
  reassignVendorOffer,
  rejectVendorOffer,
  releaseVendorOffer,
  submitVendorProfile,
  unlinkVendorDriverVehicle,
  updateVendorDriver,
  updateVendorProfile,
  updateVendorVehicle,
} from "./vendor.service";
import { readLiveTrips } from "@/features/tracking/utils/live";

const REPORT_PATHS = {
  dashboard: GOCABXI_API.vendor.dashboard,
  drivers: GOCABXI_API.vendor.driverReport,
  performance: GOCABXI_API.vendor.performanceReport,
};
export type VendorReport = keyof typeof REPORT_PATHS;

export const vendorQueries = {
  report: (name: VendorReport, range: { from: string; to: string }) =>
    queryOptions({
      queryKey: queryKeys.vendor.report(name, range),
      queryFn: ({ signal }) => getVendorReport(REPORT_PATHS[name], range.from, range.to, signal),
    }),

  live: () =>
    queryOptions({
      queryKey: queryKeys.vendor.live(),
      queryFn: async ({ signal }) => readLiveTrips(await getVendorLiveTrips(signal)),
      staleTime: 0,
    }),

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

  earnings: (status: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.earnings(status),
      queryFn: ({ signal }) => listVendorEarnings(status, signal),
    }),

  ratings: (driverId: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.ratings(driverId),
      queryFn: ({ signal }) => listVendorRatings(driverId, signal),
    }),

  settlements: () =>
    queryOptions({
      queryKey: queryKeys.vendor.settlements(),
      queryFn: ({ signal }) => listVendorSettlements(signal),
    }),

  settlement: (reference: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.settlement(reference),
      queryFn: ({ signal }) => getVendorSettlement(reference, signal),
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

  offers: (status: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.offerList(status),
      queryFn: ({ signal }) => listVendorOffers(status, signal),
    }),

  offer: (id: string) =>
    queryOptions({
      queryKey: queryKeys.vendor.offer(id),
      queryFn: ({ signal }) => getVendorOffer(id, signal),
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

  /** Accept or reject a booking offer, then load the offers again. */
  acceptOffer: (id: string) =>
    mutationOptions({
      mutationFn: () => acceptVendorOffer(id),
      meta: { invalidates: [queryKeys.vendor.offers()] },
    }),

  rejectOffer: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => rejectVendorOffer(id, body),
      meta: { invalidates: [queryKeys.vendor.offers()] },
    }),

  /** Send a driver and vehicle, change them, or give the booking back; then load the offers again. */
  assignOffer: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => assignVendorOffer(id, body),
      meta: { invalidates: [queryKeys.vendor.offers()] },
    }),

  reassignOffer: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => reassignVendorOffer(id, body),
      meta: { invalidates: [queryKeys.vendor.offers()] },
    }),

  releaseOffer: (id: string) =>
    mutationOptions({
      mutationFn: (body: unknown) => releaseVendorOffer(id, body),
      meta: { invalidates: [queryKeys.vendor.offers()] },
    }),
};
