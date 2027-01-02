// shared/api/query-keys.ts: every TanStack Query cache key in the app, in one place.
//
// Keys are lists, from broad to narrow: ["bookings"] > ["bookings", "list"] > ["bookings", "list", "upcoming"].
// Invalidating a broad key refreshes everything under it, so a mutation can say
// "bookings changed" without knowing which lists are on screen.
//
// Features import keys from here (never from another feature), so no feature depends on another.
import type { QueryParams } from "@/shared/types/api.types";

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },

  forms: {
    all: ["forms"] as const,
    options: () => [...queryKeys.forms.all, "options"] as const,
  },

  cities: {
    all: ["cities"] as const,
    list: () => [...queryKeys.cities.all, "list"] as const,
  },

  serviceTypes: {
    all: ["service-types"] as const,
    list: () => [...queryKeys.serviceTypes.all, "list"] as const,
  },

  bookings: {
    all: ["bookings"] as const,
    lists: () => [...queryKeys.bookings.all, "list"] as const,
    list: (filter: string) => [...queryKeys.bookings.lists(), filter] as const,
    details: () => [...queryKeys.bookings.all, "detail"] as const,
    detail: (reference: string) => [...queryKeys.bookings.details(), reference] as const,
    cancellation: (reference: string) => [...queryKeys.bookings.detail(reference), "cancellation"] as const,
    invoice: (reference: string) => [...queryKeys.bookings.detail(reference), "invoice"] as const,
    changes: (reference: string) => [...queryKeys.bookings.detail(reference), "changes"] as const,
    finalFare: (reference: string) => [...queryKeys.bookings.detail(reference), "final-fare"] as const,
    payments: (reference: string) => [...queryKeys.bookings.detail(reference), "payments"] as const,
    rating: (reference: string) => [...queryKeys.bookings.detail(reference), "rating"] as const,
    tracking: (reference: string) => [...queryKeys.bookings.detail(reference), "tracking"] as const,
    ratingOptions: () => [...queryKeys.bookings.all, "rating-options"] as const,
    // Not under detail(): a saved reschedule must not ask for its own preview again.
    reschedule: (reference: string, times: object | null, staff: boolean) => [...queryKeys.bookings.all, "reschedule", reference, times, staff] as const,
  },

  coupons: {
    all: ["coupons"] as const,
    offers: () => [...queryKeys.coupons.all, "offers"] as const,
  },

  support: {
    all: ["support"] as const,
    categories: () => [...queryKeys.support.all, "categories"] as const,
    tickets: () => [...queryKeys.support.all, "tickets"] as const,
    ticket: (number: string) => [...queryKeys.support.all, "ticket", number] as const,
  },

  cancellationPolicies: {
    all: ["cancellation-policies"] as const,
    list: () => [...queryKeys.cancellationPolicies.all, "list"] as const,
  },

  vendor: {
    all: ["vendor"] as const,
    profile: () => [...queryKeys.vendor.all, "profile"] as const,
    cities: () => [...queryKeys.vendor.all, "cities"] as const,
    vehicleCategories: () => [...queryKeys.vendor.all, "vehicle-categories"] as const,
    vehicles: () => [...queryKeys.vendor.all, "vehicles"] as const,
    vehicle: (id: string) => [...queryKeys.vendor.vehicles(), id] as const,
    drivers: () => [...queryKeys.vendor.all, "drivers"] as const,
    driver: (id: string) => [...queryKeys.vendor.drivers(), id] as const,
    offers: () => [...queryKeys.vendor.all, "offers"] as const,
    offerList: (status: string) => [...queryKeys.vendor.offers(), "list", status] as const,
    offer: (id: string) => [...queryKeys.vendor.offers(), "detail", id] as const,
    earnings: (status: string) => [...queryKeys.vendor.all, "earnings", status] as const,
    ratings: (driverId: string) => [...queryKeys.vendor.all, "ratings", driverId] as const,
    report: (name: string, range: object) => [...queryKeys.vendor.all, "report", name, range] as const,
    live: () => [...queryKeys.vendor.all, "live-trips"] as const,
    settlements: () => [...queryKeys.vendor.all, "settlements"] as const,
    settlement: (reference: string) => [...queryKeys.vendor.settlements(), reference] as const,
    documents: () => [...queryKeys.vendor.all, "documents"] as const,
    documentList: (base: string, history: boolean) => [...queryKeys.vendor.documents(), base, history] as const,
  },

  driver: {
    all: ["driver"] as const,
    profile: () => [...queryKeys.driver.all, "profile"] as const,
    photo: () => [...queryKeys.driver.all, "photo"] as const,
    trips: () => [...queryKeys.driver.all, "trips"] as const,
    trip: (reference: string) => [...queryKeys.driver.trips(), reference] as const,
  },

  documentTypes: {
    all: ["document-types"] as const,
  },

  admin: {
    all: ["admin"] as const,
    documents: () => [...queryKeys.admin.all, "documents"] as const,
    documentList: (base: string, history: boolean) => [...queryKeys.admin.documents(), base, history] as const,
    documentQueue: (status: string, ownerType: string) => [...queryKeys.admin.documents(), "queue", status, ownerType] as const,
    /** Any admin list or record, by its proxy path and filters. */
    resource: (path: string, query?: QueryParams) => [...queryKeys.admin.all, path, query ?? null] as const,
  },
} as const;
