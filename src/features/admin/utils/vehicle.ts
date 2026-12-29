// features/admin/utils/vehicle.ts: the API may name a vehicle's type only by id; screens show its name.
import { get, str } from "@/shared/utils/pick";
import type { Row } from "./rows";

/** The vehicle with `vehicleType` as a name, from the nested category or the admin's vehicle types list. */
export function withVehicleType(vehicle: Row, types: Row[]): Row {
  const name = str(get(vehicle, "vehicleCategory.name")) ?? str(types.find((t) => t.id === vehicle.vehicleCategoryId)?.name);
  if (!name) return vehicle;
  return Object.fromEntries(
    Object.entries(vehicle).map(([key, value]) => (key === "vehicleCategoryId" || key === "vehicleCategory" ? ["vehicleType", name] : [key, value])),
  );
}
