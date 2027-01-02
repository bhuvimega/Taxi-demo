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
    vehiclePhoto: (id: string) => `/vendor/vehicles/${enc(id)}/photo`, // PUT multipart "file" -> { url, expiresAt }
    drivers: "/vendor/drivers",
    driver: (id: string) => `/vendor/drivers/${enc(id)}`,
    deactivateDriver: (id: string) => `/vendor/drivers/${enc(id)}/deactivate`, // { reason }
    driverPhoto: (id: string) => `/vendor/drivers/${enc(id)}/photo`, // PUT multipart "file" -> { url, expiresAt }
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
    ratings: "/vendor/ratings", // ?driverId=
    liveTracking: "/vendor/tracking/live", // {total, noSignal, trips}
    dashboard: "/vendor/dashboard", // ?from=&to= (Indian dates, included)
    driverReport: "/vendor/reports/drivers", // ?from=&to=
    performanceReport: "/vendor/reports/performance", // ?from=&to=
    documents: "/vendor/documents", // the company's; GET ?history=true, POST multipart (Vendor Admin only)
    driverDocuments: (id: string) => `/vendor/drivers/${enc(id)}/documents`,
    vehicleDocuments: (id: string) => `/vendor/vehicles/${enc(id)}/documents`,
  },
  driver: {
    profile: "/driver/profile", // the signed-in driver's own details; refused for any other account
    trips: "/driver/trips",
    trip: (reference: string) => `/driver/trips/${enc(reference)}`,
    tripAction: (reference: string, action: string) => `/driver/trips/${enc(reference)}/${action}`, // POST confirm|en-route|arrived|start|complete|exception
    tripLocation: (reference: string) => `/driver/trips/${enc(reference)}/location`, // POST { points: [{ latitude, longitude, accuracy?, speed?, heading?, recordedAt? }] }
  },
  myPhoto: "/me/photo", // the driver's own: GET {url, expiresAt} or 404, PUT multipart "file", DELETE
  forms: {
    options: "/forms/options", // public: the enquiry types, and whether a security check is needed
    contact: "/forms/contact", // public POST { fullName, mobile, email, type, subject, message, consent, bookingReference?, faxNumber }
  },
  documents: {
    types: "/document-types", // {vendor, driver, vehicle}: [{key, label}]
    // `base` is one of the vendor's or admin's document lists above and below.
    one: (base: string, id: string) => `${base}/${enc(id)}`, // DELETE (vendor; pending or rejected only)
    file: (base: string, id: string, side: string) => `${base}/${enc(id)}/files/${enc(side)}`, // {url, expiresAt, contentType}
    action: (base: string, id: string, action: "verify" | "reject") => `${base}/${enc(id)}/${action}`, // POST; reject { reason }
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
  coupons: {
    offers: "/coupons/offers", // public
    check: "/coupons/check", // POST { quoteId, vehicleCategoryId, codes }
  },
  support: {
    categories: "/support/categories",
    tickets: "/support/tickets", // GET ?status=, POST { category, subject, description, bookingReference? }
    ticket: (number: string) => `/support/tickets/${enc(number)}`,
    messages: (number: string) => `/support/tickets/${enc(number)}/messages`, // POST { body }
    close: (number: string) => `/support/tickets/${enc(number)}/close`, // no body
  },
  ratingOptions: "/ratings/options", // the aspects and tags a rating can use
  bookings: {
    list: "/bookings", // ?filter=upcoming|completed|cancelled
    rating: (reference: string) => `/bookings/${enc(reference)}/rating`, // GET reads, PUT { stars, aspects?, tags?, comment? }
    create: "/bookings", // send an Idempotency-Key header
    one: (reference: string) => `/bookings/${enc(reference)}`, // GET reads, PATCH { passengerName?, passengerMobile?, passengerEmail?, specialNotes? }
    reschedule: (reference: string) => `/bookings/${enc(reference)}/reschedule`, // GET ?pickupAt=&returnAt= previews, POST { pickupAt, returnAt?, reason? }
    changes: (reference: string) => `/bookings/${enc(reference)}/changes`,
    cancel: (reference: string) => `/bookings/${enc(reference)}/cancel`,
    payments: (reference: string) => `/bookings/${enc(reference)}/payments`, // POST creates the Razorpay order, GET lists the payments
    tracking: (reference: string) => `/bookings/${enc(reference)}/tracking`, // where the car is while the trip is on
    finalFare: (reference: string) => `/bookings/${enc(reference)}/final-fare`, // after the trip: total, paid and balance
    cancellation: (reference: string) => `/bookings/${enc(reference)}/cancellation`, // what cancelling now would cost
    invoice: (reference: string) => `/bookings/${enc(reference)}/invoice`,
    invoiceHtml: (reference: string) => `/bookings/${enc(reference)}/invoice.html`, // printable page
    creditNoteHtml: (reference: string, number: string) => `/bookings/${enc(reference)}/credit-notes/${enc(number)}/html`,
  },
  cancellationPolicies: "/cancellation-policies", // public: the charges by time before pickup
  payments: {
    verify: "/payments/verify", // only the API's answer marks the booking paid
  },
  admin: {
    ratings: "/admin/ratings", // ?maxStars=&driverId=&vendorId=&hidden=&from=&to=
    ratingAction: (id: string, action: string) => `/admin/ratings/${enc(id)}/${action}`, // POST hide { reason } | restore
    dashboard: "/admin/dashboard", // ?from=&to= (Indian dates, included)
    report: (name: string) => `/admin/reports/${enc(name)}`, // ?from=&to=&groupBy=&format=json|csv
    supportSummary: "/admin/support/summary", // counts
    supportCategories: "/admin/support/categories", // GET, POST { key, name, sortOrder? }; PATCH /{key} { name?, sortOrder?, isActive? }
    supportSla: "/admin/support/sla",
    supportSlaPriority: (priority: string) => `/admin/support/sla/${enc(priority)}`, // PUT { responseMinutes, resolutionMinutes }
    tickets: "/admin/support/tickets", // GET ?status=&priority=&category=&team=&breached=&escalated=&q=, POST creates
    ticket: (number: string) => `/admin/support/tickets/${enc(number)}`, // GET, PATCH { priority?, category?, status? }
    ticketAction: (number: string, action: string) => `/admin/support/tickets/${enc(number)}/${action}`, // POST messages|assign|resolve|close|reopen|escalate
    reschedule: (reference: string) => `/admin/bookings/${enc(reference)}/reschedule`, // GET ?pickupAt=&returnAt= previews, POST { pickupAt, returnAt?, reason, keepFare? }
    changes: (reference: string) => `/admin/bookings/${enc(reference)}/changes`,
    liveTracking: "/admin/tracking/live", // {total, noSignal, trips}
    bookingTracking: (reference: string) => `/admin/bookings/${enc(reference)}/tracking`, // also after the trip, with the path
    enquiries: "/admin/enquiries", // ?type=&status=&q=&page=
    enquiry: (id: string) => `/admin/enquiries/${enc(id)}`, // PATCH { status?, notes? }
    settings: "/admin/settings", // used to confirm an admin login really has admin rights
    finalFare: (reference: string) => `/admin/bookings/${enc(reference)}/final-fare`, // GET reads, POST { waive?, adjustment?, reason }
    bookingInvoice: (reference: string) => `/admin/bookings/${enc(reference)}/invoice`, // POST generates it (no body)
    invoices: "/admin/invoices",
    invoice: (number: string) => `/admin/invoices/${enc(number)}`,
    invoiceCreditNotes: (number: string) => `/admin/invoices/${enc(number)}/credit-notes`, // POST raises one
    creditNotes: "/admin/credit-notes",
    creditNote: (number: string) => `/admin/credit-notes/${enc(number)}`,
    creditNoteHtml: (number: string) => `/admin/credit-notes/${enc(number)}/html`, // printable page
    creditNotesCsv: "/admin/credit-notes.csv",
    refunds: "/admin/refunds", // ?status=
    retryRefund: (id: string) => `/admin/refunds/${enc(id)}/retry`, // POST, no body; only a failed refund
    settlements: "/admin/settlements", // GET ?vendorId=&status=, POST { vendorId, upTo?, notes? }
    settlement: (reference: string) => `/admin/settlements/${enc(reference)}`,
    settlementAction: (reference: string, action: "approve" | "paid" | "cancel") => `/admin/settlements/${enc(reference)}/${action}`, // POST
    coupons: "/admin/coupons", // GET ?status=&q=, POST CreateCouponDto
    coupon: (id: string) => `/admin/coupons/${enc(id)}`, // GET, PATCH, DELETE
    couponRedemptions: (id: string) => `/admin/coupons/${enc(id)}/redemptions`,
    couponAction: (id: string, action: "pause" | "activate") => `/admin/coupons/${enc(id)}/${action}`, // POST
    documents: "/admin/documents", // the queue: ?status=&ownerType=&vendorId=
    ownerDocuments: (owner: "vendors" | "drivers" | "vehicles", id: string) => `/admin/${owner}/${enc(id)}/documents`,
  },
} as const;
