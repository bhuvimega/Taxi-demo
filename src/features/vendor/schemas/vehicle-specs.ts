// features/vendor/schemas/vehicle-specs.ts: the vendor's vehicle form (CreateVehicleDto / UpdateVehicleDto).
import { FUEL_TYPES } from "@/config/statuses";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { pretty } from "@/features/admin/utils/rows";

/** The vehicle type choices are the vendor's own categories. */
export function vehicleSpec(categories: { value: string; label: string }[]): FieldSpec[] {
  return [
    { name: "registrationNumber", label: "Registration number", type: "text", required: true, hint: "e.g. TN 01 AB 1234", group: "Vehicle" },
    { name: "vehicleCategoryId", label: "Vehicle type", type: "select", required: true, options: categories, hint: categories.length === 0 ? "Add your vehicle types in Vendor details first." : undefined },
    { name: "make", label: "Make", type: "text", required: true },
    { name: "model", label: "Model", type: "text", required: true },
    { name: "fuelType", label: "Fuel type", type: "select", required: true, options: FUEL_TYPES.map((value) => ({ value, label: pretty(value) })) },
    { name: "seatingCapacity", label: "Seats", type: "number", required: true },
    { name: "manufacturingYear", label: "Year made", type: "number" },
    { name: "color", label: "Colour", type: "text" },
    { name: "hasAc", label: "Air conditioned", type: "bool", defaultValue: true },
    { name: "insuranceExpiry", label: "Insurance expiry", type: "date", required: true, group: "Document expiry dates" },
    { name: "permitExpiry", label: "Permit expiry", type: "date", required: true },
    { name: "fitnessExpiry", label: "Fitness expiry", type: "date", required: true },
    { name: "pucExpiry", label: "PUC expiry", type: "date" },
  ];
}
