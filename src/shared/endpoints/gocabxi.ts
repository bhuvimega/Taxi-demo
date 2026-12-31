// shared/endpoints/gocabxi.ts: paths on the GoCabxi API (https://api.gocabxi.com/api/docs).
// The browser calls these DIRECTLY with `gocabxi` from shared/api/gocabxi-client.ts.
// If the API renames a path, change it here once.
const enc = encodeURIComponent;

/** Paths on the GoCabxi API, relative to /api/v1 (see GOCABXI_API_BASE_URL in config/env.ts). Matches https://api.gocabxi.com/api/docs. */
export const GOCABXI_API = {
  health: "/health",
  cities: "/cities",
  vehicleCategories: "/vehicle-categories",
  vendor: {
    profile: "/vendor/profile", // the signed-in vendor's own details
    submit: "/vendor/profile/submit", // send the details for review (no body)
    vehicles: "/vendor/vehicles",
    vehicle: (id: string) => `/vendor/vehicles/${enc(id)}`,
    deactivateVehicle: (id: string) => `/vendor/vehicles/${enc(id)}/deactivate`, // { reason }
    drivers: "/vendor/drivers",
    driver: (id: string) => `/vendor/drivers/${enc(id)}`,
    deactivateDriver: (id: string) => `/vendor/drivers/${enc(id)}/deactivate`, // { reason }
    driverVehicles: (id: string) => `/vendor/drivers/${enc(id)}/vehicles`, // POST { vehicleId } links
    driverVehicle: (id: string, vehicleId: string) => `/vendor/drivers/${enc(id)}/vehicles/${enc(vehicleId)}`, // DELETE unlinks
    offers: "/vendor/offers", // ?status=offered|accepted|rejected|expired|withdrawn
    offer: (id: string) => `/vendor/offers/${enc(id)}`,
    acceptOffer: (id: string) => `/vendor/offers/${enc(id)}/accept`, // no body
    rejectOffer: (id: string) => `/vendor/offers/${enc(id)}/reject`, // { reason }
    assignOffer: (id: string) => `/vendor/offers/${enc(id)}/assign`, // { driverId, vehicleId, reason? }
    reassignOffer: (id: string) => `/vendor/offers/${enc(id)}/reassign`, // { driverId, vehicleId, reason }
    releaseOffer: (id: string) => `/vendor/offers/${enc(id)}/release`, // { reason }
    earnings: "/vendor/earnings", // ?status=pending|on_hold|in_settlement|settled
    settlements: "/vendor/settlements",
    settlement: (reference: string) => `/vendor/settlements/${enc(reference)}`,
  },
  driver: {
    profile: "/driver/profile", // the signed-in driver's own details; refused for any other account
    trips: "/driver/trips",
    trip: (reference: string) => `/driver/trips/${enc(reference)}`,
    tripAction: (reference: string, action: string) => `/driver/trips/${enc(reference)}/${action}`, // POST confirm|en-route|arrived|start|complete|exception
  },
  serviceTypes: "/service-types", // trip types: one way, round trip, airport, local rental
  quotes: {
    create: "/quotes",
    one: (id: string) => `/quotes/${enc(id)}`,
  },
  auth: {
    requestOtp: "/auth/otp/request",
    verifyOtp: "/auth/otp/verify",
    login: "/auth/login", // admin password login
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    logoutAll: "/auth/logout-all",
    me: "/auth/me",
  },
  bookings: {
    list: "/bookings", // ?filter=upcoming|completed|cancelled
    create: "/bookings", // send an Idempotency-Key header
    one: (reference: string) => `/bookings/${enc(reference)}`,
    cancel: (reference: string) => `/bookings/${enc(reference)}/cancel`,
    payments: (reference: string) => `/bookings/${enc(reference)}/payments`, // POST creates the Razorpay order
    cancellation: (reference: string) => `/bookings/${enc(reference)}/cancellation`, // what cancelling now would cost
  },
  cancellationPolicies: "/cancellation-policies", // public: the charges by time before pickup
  payments: {
    verify: "/payments/verify", // only the API's answer marks the booking paid
  },
  admin: {
    settings: "/admin/settings", // used to confirm an admin login really has admin rights
  },
} as const;
