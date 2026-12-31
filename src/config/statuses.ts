// config/statuses.ts: the fixed lists of values the GoCabxi API uses. Change them here if the API adds one.

/** Tabs on "My Trips" and the `filter` the bookings list accepts. */
export const TRIP_FILTERS = ["upcoming", "completed", "cancelled"] as const;
export type TripFilter = (typeof TRIP_FILTERS)[number];

export const SERVICE_TYPES = ["one_way", "round_trip", "airport", "local_rental"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

/** A booking's life, in order. */
export const BOOKING_STATUSES = [
  "pending_payment",
  "payment_confirmed",
  "confirmed",
  "vendor_offered",
  "vendor_accepted",
  "driver_assigned",
  "driver_reached",
  "trip_started",
  "trip_completed",
  "invoice_generated",
  "settled",
  "cancelled",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** A trip's life, as GET /admin/trips filters it. */
export const TRIP_STATUSES = ["assigned", "confirmed", "en_route", "arrived", "started", "completed", "cancelled"] as const;

export const PAYMENT_STATUSES = ["initiated", "paid", "failed", "refunded", "partially_refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const FUEL_TYPES = ["petrol", "diesel", "cng", "electric", "hybrid"] as const;

/** A vendor's life, from application to leaving. */
export const VENDOR_STATUSES = ["draft", "submitted", "under_review", "rejected", "approved", "active", "suspended", "deactivated"] as const;

export const BUSINESS_TYPES = ["proprietorship", "partnership", "private_limited", "llp", "public_limited", "other"] as const;

export const DRIVER_STATUSES = ["pending", "rejected", "active", "suspended", "deactivated"] as const;

export const VEHICLE_STATUSES = ["pending", "rejected", "active", "suspended", "deactivated"] as const;
