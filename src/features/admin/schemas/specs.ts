// features/admin/specs.ts: the forms of the admin panel, written from your API's request shapes
// (CreateCityDto, CreateVehicleCategoryDto, CreatePricingRuleDto ...). If the API changes a
// field, change it here once and every create/edit form follows.
import { BOOKING_STATUSES, BUSINESS_TYPES, FUEL_TYPES, SERVICE_TYPES } from "@/config/statuses";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { pretty } from "@/features/admin/utils/rows";
import { humanize } from "@/shared/utils/format-text";

const opts = (...values: readonly string[]) => values.map((v) => ({ value: v, label: v === "cng" ? "CNG" : humanize(v) }));


export const cityFields: FieldSpec[] = [
  { name: "name", label: "City name", type: "text", required: true },
  { name: "state", label: "State", type: "text", required: true },
  { name: "countryCode", label: "Country code", type: "text", defaultValue: "IN" },
  { name: "latitude", label: "Latitude", type: "number", hint: "e.g. 13.0827", clearable: true },
  { name: "longitude", label: "Longitude", type: "number", hint: "e.g. 80.2707", clearable: true },
  { name: "serviceTypes", label: "Trip types offered here", type: "multi", options: opts(...SERVICE_TYPES), hint: "Replaces the list on save." },
  { name: "isActive", label: "Active", type: "bool", defaultValue: true },
];

export const vehicleFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true, hint: "e.g. Sedan" },
  { name: "examples", label: "Example cars", type: "text", hint: "e.g. Swift Dzire, Toyota Etios", clearable: true },
  { name: "seatingCapacity", label: "Seats", type: "number", required: true },
  { name: "luggageCapacity", label: "Luggage (bags)", type: "number" },
  { name: "fuelTypes", label: "Fuel types", type: "multi", options: opts(...FUEL_TYPES) },
  { name: "hasAc", label: "Air conditioned", type: "bool", defaultValue: true },
  { name: "imageUrl", label: "Image address", type: "text", clearable: true },
  { name: "sortOrder", label: "Sort order", type: "number", defaultValue: "0" },
  { name: "isActive", label: "Active", type: "bool", defaultValue: true },
];

export const serviceTypeFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text" },
  { name: "description", label: "Description", type: "textarea", clearable: true },
  { name: "minLeadMinutes", label: "Minimum minutes between booking and pickup", type: "number" },
  { name: "sortOrder", label: "Sort order", type: "number" },
  { name: "isActive", label: "Active", type: "bool", defaultValue: true },
];

export const settingsFields: FieldSpec[] = [
  { name: "gstRatePercent", label: "GST on fares (%)", type: "number", hint: "e.g. 5 or 18. A pricing rule can override it." },
  { name: "nightStart", label: "Night charge from (IST)", type: "time", hint: "HH:MM, e.g. 22:00" },
  { name: "nightEnd", label: "Night charge until (IST)", type: "time", hint: "HH:MM, e.g. 06:00" },
];

const policy = opts("included", "excluded", "actual");

export const pricingFields: FieldSpec[] = [
  { name: "name", label: "Rule name", type: "text", required: true, group: "Where it applies", hint: "e.g. Chennai sedan one way" },
  { name: "serviceType", label: "Trip type", type: "select", required: true, options: opts(...SERVICE_TYPES) },
  { name: "vehicleCategoryId", label: "Vehicle", type: "ref", required: true, refPath: "admin/vehicle-categories" },
  { name: "cityId", label: "Pickup city", type: "ref", refPath: "admin/cities", hint: "Leave empty for all cities.", clearable: true },
  { name: "destinationCityId", label: "Drop city", type: "ref", refPath: "admin/cities", hint: "Only for a fixed route. Needs a pickup city.", clearable: true },

  { name: "method", label: "Method", type: "select", required: true, options: opts("per_km", "fixed", "package"), group: "Fare" },
  { name: "baseFare", label: "Base fare (Rs)", type: "number" },
  { name: "perKmRate", label: "Rate per km (Rs)", type: "number" },
  { name: "includedKm", label: "Km covered by the base fare", type: "number" },
  { name: "extraKmRate", label: "Rate per km beyond included km (Rs)", type: "number" },
  { name: "minKmPerDay", label: "Round trips: minimum km billed per day", type: "number" },
  { name: "minimumFare", label: "Minimum fare (Rs)", type: "number" },
  { name: "gstRatePercent", label: "GST % for this rule", type: "number", hint: "Empty = platform setting.", clearable: true },

  { name: "packageHours", label: "Local rental: package hours", type: "number", group: "Local rental", clearable: true },
  { name: "extraHourRate", label: "Rate per extra hour (Rs)", type: "number" },

  { name: "driverAllowanceMode", label: "Driver allowance", type: "select", options: opts("included", "charged", "excluded"), group: "Charges" },
  { name: "driverAllowance", label: "Driver allowance per day (Rs)", type: "number", hint: "When charged." },
  { name: "nightCharge", label: "Night charge (Rs)", type: "number" },
  { name: "nightStart", label: "Night from (IST)", type: "time", hint: "Empty = platform setting.", clearable: true },
  { name: "nightEnd", label: "Night until (IST)", type: "time", clearable: true },
  { name: "waitingFreeMinutes", label: "Free waiting minutes", type: "number" },
  { name: "waitingPerMinute", label: "Waiting charge per minute (Rs)", type: "number" },

  { name: "tollPolicy", label: "Toll", type: "select", options: policy, group: "Toll, parking, permit" },
  { name: "toll", label: "Toll amount (Rs)", type: "number", hint: "Added when included." },
  { name: "parkingPolicy", label: "Parking", type: "select", options: policy },
  { name: "parking", label: "Parking amount (Rs)", type: "number" },
  { name: "permitPolicy", label: "Permit", type: "select", options: policy },
  { name: "permit", label: "Permit amount (Rs)", type: "number" },

  { name: "effectiveFrom", label: "Effective from", type: "datetime", group: "Validity", hint: "Empty = now." },
  { name: "effectiveUntil", label: "Effective until", type: "datetime", hint: "Empty = no end." },
  { name: "isActive", label: "Active", type: "bool", defaultValue: true },
];

export const previewFields: FieldSpec[] = [
  { name: "serviceType", label: "Trip type", type: "select", required: true, options: opts(...SERVICE_TYPES) },
  { name: "vehicleCategoryId", label: "Vehicle", type: "ref", required: true, refPath: "admin/vehicle-categories" },
  { name: "cityId", label: "Pickup city", type: "ref", refPath: "admin/cities" },
  { name: "destinationCityId", label: "Drop city", type: "ref", refPath: "admin/cities" },
  { name: "distanceKm", label: "Distance (km)", type: "number", required: true },
  { name: "pickupAt", label: "Pickup", type: "datetime", required: true },
  { name: "days", label: "Days", type: "number" },
  { name: "hours", label: "Hours (local rental)", type: "number" },
  { name: "discount", label: "Discount (Rs)", type: "number" },
];

/** POST /admin/bookings/{reference}/final-fare (AdjustFinalFareDto). */
export const adjustFareFields: FieldSpec[] = [
  { name: "waive", label: "Do not charge", type: "multi", options: opts("extra_km", "waiting", "toll", "parking") },
  { name: "adjustment", label: "Adjustment before GST (Rs)", type: "number", hint: "e.g. 150 adds, -100 takes off." },
  { name: "reason", label: "Reason", type: "textarea", required: true },
];

/** POST /admin/invoices/{number}/credit-notes (CreateCreditNoteDto). */
export const creditNoteFields: FieldSpec[] = [
  { name: "fareAmount", label: "Fare to credit, before GST (Rs)", type: "number", hint: "GST on it is reversed too." },
  { name: "tollsAmount", label: "Tolls and parking to credit (Rs)", type: "number", hint: "No GST." },
  { name: "reason", label: "Reason", type: "textarea", required: true },
  { name: "refund", label: "Refund the customer", type: "bool", defaultValue: true, hint: "Sends the money back to the customer's payment. Untick if it is settled another way. Companies that pay later always get it on their next statement." },
  { name: "recoverFromVendor", label: "Lower the vendor payout", type: "bool", defaultValue: false, hint: "Also takes it off what the vendor is paid for this trip. Only works before that payout is settled." },
];

/** POST /admin/settlements (CreateSettlementDto). */
export const newSettlementFields: FieldSpec[] = [
  { name: "vendorId", label: "Vendor", type: "ref", required: true, refPath: "admin/vendors", refLabel: "displayName" },
  { name: "upTo", label: "Up to", type: "date", hint: "Includes invoices issued up to the end of this day. Empty = now." },
  { name: "notes", label: "Notes", type: "textarea" },
];

/** POST /admin/settlements/{reference}/paid (MarkSettlementPaidDto). */
export const settlementPaidFields: FieldSpec[] = [
  { name: "paymentReference", label: "Bank transfer reference (UTR)", type: "text", required: true },
  { name: "paidAt", label: "Paid on", type: "date", hint: "Empty = now." },
];

export const statusFields: FieldSpec[] = [
  { name: "status", label: "New status", type: "select", required: true, options: opts(...BOOKING_STATUSES) },
  { name: "cancellationCharge", label: "Cancellation charge", type: "select", options: [{ value: "none", label: "No charge (full refund)" }, { value: "policy", label: "As per cancellation policy" }, { value: "no_show", label: "No-show charge" }], hint: "Only when cancelling a paid booking." },
  { name: "reason", label: "Reason", type: "text", hint: "Required by the API when cancelling or moving a booking backwards." },
];

/** POST /admin/vendors. The address, billing address and bank boxes are sent as objects (see utils/vendor). */
const vendorFields: FieldSpec[] = [
  { name: "displayName", label: "Business name", type: "text", required: true, group: "Business" },
  { name: "legalName", label: "Legal name", type: "text" },
  { name: "businessType", label: "Business type", type: "select", options: opts(...BUSINESS_TYPES) },
  { name: "yearsInBusiness", label: "Years in business", type: "number" },
  { name: "contactName", label: "Contact person", type: "text", required: true, group: "Contact" },
  { name: "mobile", label: "Mobile", type: "text", required: true, hint: "With country code, e.g. +919876543210. This person becomes the vendor admin." },
  { name: "email", label: "Email", type: "text" },
  { name: "alternateMobile", label: "Alternate mobile", type: "text" },
  { name: "website", label: "Website", type: "text" },
  { name: "line1", label: "Address line 1", type: "text", group: "Address (optional)", hint: "If you add an address, city, state and pincode are needed too." },
  { name: "line2", label: "Address line 2", type: "text" },
  { name: "city", label: "City", type: "text" },
  { name: "state", label: "State", type: "text" },
  { name: "pincode", label: "Pincode", type: "text" },
  { name: "billingLine1", label: "Billing address line 1", type: "text", group: "Billing address (if different)", hint: "If you add it, city, state and pincode are needed too." },
  { name: "billingLine2", label: "Billing address line 2", type: "text" },
  { name: "billingCity", label: "Billing city", type: "text" },
  { name: "billingState", label: "Billing state", type: "text" },
  { name: "billingPincode", label: "Billing pincode", type: "text" },
  { name: "pan", label: "PAN", type: "text", group: "Tax and fleet" },
  { name: "gstin", label: "GST number", type: "text" },
  { name: "registrationNumber", label: "Business registration number", type: "text" },
  { name: "driverCapacity", label: "Drivers (approx.)", type: "number" },
  { name: "vehicleCapacity", label: "Vehicles (approx.)", type: "number" },
  { name: "serviceTypes", label: "Trip types served", type: "multi", options: SERVICE_TYPES.map((v) => ({ value: v, label: pretty(v) })) },
];

type CouponOptions = { value: string; label: string }[];

/** CreateCouponDto / UpdateCouponDto, without the routes. Only the box of the chosen discount type is shown. */
export function couponFields(editing: boolean, lists: { serviceTypeIds: CouponOptions; vehicleCategoryIds: CouponOptions; cityIds: CouponOptions }): FieldSpec[] {
  const percent = { name: "discountType", value: "percent" };
  return [
    { name: "name", label: "Name", type: "text", required: true, hint: "e.g. ₹100 off your first ride" },
    { name: "code", label: "Code", type: "text", hint: editing ? "Letters, digits, - or _." : "Letters, digits, - or _. Empty = made for you." },
    { name: "description", label: "Description", type: "textarea" },
    { name: "discountType", label: "Discount type", type: "select", required: true, options: opts("percent", "fixed").map((o) => ({ ...o, label: pretty(o.value) })) },
    { name: "percent", label: "Percent off", type: "number", showWhen: percent },
    { name: "maxDiscount", label: "Maximum discount (Rs)", type: "number", showWhen: percent, hint: "Empty = no cap." },
    { name: "amount", label: "Amount off (Rs)", type: "number", showWhen: { name: "discountType", value: "fixed" } },
    { name: "minFare", label: "Minimum fare (Rs)", type: "number", hint: "Before discount and GST." },
    {
      name: "customerEligibility",
      label: "Who can use it",
      type: "select",
      required: true,
      defaultValue: "all",
      options: [
        { value: "all", label: "All customers" },
        { value: "new", label: "New customers (first booking)" },
        { value: "existing", label: "Existing customers (travelled before)" },
      ],
    },
    { name: "usageLimit", label: "Total use limit", type: "number", hint: "Empty = no limit." },
    { name: "perCustomerLimit", label: "Uses per customer", type: "number", hint: editing ? "Empty = no limit." : "Empty = 1." },
    { name: "startsAt", label: "Start date", type: "date", hint: editing ? undefined : "Empty = now." },
    { name: "endsAt", label: "End date", type: "date", hint: "Empty = no end." },
    { name: "stackable", label: "Can be combined with other stackable coupons", type: "bool" },
    { name: "visible", label: "Show under Offers in the apps", type: "bool" },
    { name: "serviceTypeIds", label: "Trip types", type: "multi", options: lists.serviceTypeIds, hint: "None ticked = all." },
    { name: "vehicleCategoryIds", label: "Vehicle types", type: "multi", options: lists.vehicleCategoryIds, hint: "None ticked = all." },
    { name: "cityIds", label: "Pickup cities", type: "multi", options: lists.cityIds, hint: "None ticked = all." },
  ];
}

export const reasonFields: FieldSpec[] = [{ name: "reason", label: "Reason", type: "textarea" }];
export const requiredReasonFields: FieldSpec[] = [{ name: "reason", label: "Reason", type: "textarea", required: true }];

/** POST /admin/bookings/{reference}/trip/start: an admin override. */
export const startTripFields: FieldSpec[] = [
  { name: "reason", label: "Reason", type: "textarea", required: true, hint: "This starts the trip in place of the driver." },
];

/** POST /admin/bookings/{reference}/trip/complete: an admin override. Only the reason is required. */
export const completeTripFields: FieldSpec[] = [
  { name: "odometerKm", label: "Odometer at the end (km)", type: "number" },
  { name: "actualKm", label: "Distance travelled (km)", type: "number", hint: "Used when there are no odometer readings." },
  { name: "waitingMinutes", label: "Waiting minutes", type: "number" },
  { name: "toll", label: "Toll paid (Rs)", type: "number" },
  { name: "parking", label: "Parking paid (Rs)", type: "number" },
  { name: "otherExpenses", label: "Other expenses (Rs)", type: "number" },
  { name: "notes", label: "Notes", type: "textarea" },
  { name: "reason", label: "Reason", type: "textarea", required: true, hint: "This completes the trip in place of the driver." },
];

const vendorBankFields: FieldSpec[] = [
  { name: "accountHolderName", label: "Account holder name", type: "text", group: "Bank details (optional)", hint: "For bank details, fill the holder name, account number and IFSC." },
  { name: "accountNumber", label: "Account number", type: "text" },
  { name: "ifsc", label: "IFSC code", type: "text" },
  { name: "bankName", label: "Bank name", type: "text" },
  { name: "branch", label: "Branch", type: "text" },
  { name: "settlementPreference", label: "Pay the vendor by", type: "select", options: opts("bank_transfer", "upi") },
  { name: "upiId", label: "UPI ID", type: "text" },
];

/** POST /admin/bookings/{reference}/dispatch/offer. */
export const offerFields: FieldSpec[] = [
  { name: "vendorId", label: "Vendor", type: "ref", required: true, refPath: "admin/vendors?status=active", refLabel: "displayName" },
  ...requiredReasonFields,
];

/** POST /admin/bookings/{reference}/dispatch/assign. Only the chosen vendor's active drivers and vehicles are offered. */
export function assignFields(vendorId: string): FieldSpec[] {
  const owned = `vendorId=${encodeURIComponent(vendorId)}&status=active`;
  return [
    { name: "driverId", label: "Driver", type: "ref", required: true, refPath: `admin/drivers?${owned}`, refLabel: "fullName" },
    { name: "vehicleId", label: "Vehicle", type: "ref", required: true, refPath: `admin/vehicles?${owned}`, refLabel: "registrationNumber" },
    ...requiredReasonFields,
  ];
}

type Choices = { value: string; label: string }[];

/**
 * The whole vendor form. The city and vehicle type choices come from the admin lists.
 * Editing (PATCH) has the same boxes without the mobile, which the API does not let change.
 */
export function vendorSpec(cities: Choices, vehicles: Choices, editing = false): FieldSpec[] {
  const spec: FieldSpec[] = [
    ...vendorFields,
    { name: "cityIds", label: "Cities served", type: "multi", options: cities, group: "Cities and vehicles" },
    { name: "vehicleCategoryIds", label: "Vehicle types", type: "multi", options: vehicles },
    ...vendorBankFields,
  ];
  if (!editing) return spec;
  return spec
    .filter((f) => f.name !== "mobile")
    .map((f) => (f.name === "accountNumber" ? { ...f, hint: "To change any bank detail, type the account number again." } : f));
}

/** How many time windows the cancellation policy form has boxes for (see utils/policy). */
export const POLICY_WINDOWS = 4;

/** POST and PATCH /admin/cancellation-policies. The window boxes are sent together as `windows`. */
export const cancellationFields: FieldSpec[] = [
  { name: "name", label: "Policy name", type: "text", required: true, group: "Policy" },
  { name: "serviceType", label: "Trip type", type: "select", options: opts(...SERVICE_TYPES), hint: "Leave empty for every trip type that has no policy of its own.", clearable: true },
  ...Array.from({ length: POLICY_WINDOWS }, (_, i): FieldSpec[] => [
    { name: `hours${i + 1}`, label: "Cancelled at least (hours before pickup)", type: "number", group: `Time window ${i + 1}`, hint: i === 0 ? "Example: 24. Give the last window 0." : undefined },
    { name: `percent${i + 1}`, label: "Charge (% of fare)", type: "number" },
    { name: `fixed${i + 1}`, label: "Extra fixed charge (Rs)", type: "number" },
  ]).flat(),
  { name: "noShowChargePercent", label: "No-show charge (% of fare)", type: "number", group: "No-show and dates" },
  { name: "effectiveFrom", label: "Starts from", type: "datetime", hint: "Empty = now for a new policy, unchanged when editing." },
  { name: "effectiveUntil", label: "Ends at", type: "datetime" },
  { name: "isActive", label: "Active", type: "bool", defaultValue: true },
];

/** PUT /admin/vendors/{id}/commercial-terms. */
export const commercialTermsFields: FieldSpec[] = [
  { name: "model", label: "How the vendor is paid", type: "select", required: true, options: opts("commission", "fixed_payout") },
  { name: "commissionPercent", label: "Commission (%)", type: "number", hint: "The share of the fare GoCabxi keeps. For Commission." },
  { name: "fixedPayout", label: "Fixed payout (Rs)", type: "number", hint: "Paid to the vendor per trip. For Fixed payout." },
  { name: "minimumPayout", label: "Minimum payout (Rs)", type: "number" },
  { name: "effectiveFrom", label: "Starts from", type: "datetime", hint: "Empty = now." },
  { name: "notes", label: "Notes", type: "textarea" },
];
