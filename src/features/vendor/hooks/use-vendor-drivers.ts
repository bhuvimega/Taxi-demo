"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { initialValues, type FieldSpec } from "@/features/admin/schemas/form";
import { extractRows, cell, type Row } from "@/features/admin/utils/rows";
import { vendorRow } from "@/features/admin/utils/vendor";
import { photoOf } from "@/features/photos/utils/photo";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { isObj, pick, str } from "@/shared/utils/pick";
import { vendorMutations, vendorQueries } from "../api/vendor.queries";
import { driverSpec } from "../schemas/driver-specs";
import { driverBody, driverRow, driverRows, driverView, lastFour, licenceWarning, linkedVehicles, type LinkedVehicle } from "../utils/driver";

/** The city choices (the vendor's own cities; `current` stays listed when editing) and the vendor's vehicles. */
function useDriverChoices(current?: unknown) {
  const enabled = useAuthStatus("customer") === "in";
  const profile = useQuery({ ...vendorQueries.profile(), enabled });
  const allCities = useQuery({ ...vendorQueries.cities(), enabled });
  const vehicles = useQuery({ ...vendorQueries.vehicles(), enabled });
  const own = vendorRow(profile.data).cityIds as string[];
  const cities = extractRows(allCities.data)
    .filter((c) => own.includes(String(c.id)) || String(c.id) === String(current))
    .map((c) => ({ value: String(c.id), label: cell(c.name) }));
  return {
    enabled,
    cities,
    vehicles: extractRows(vehicles.data),
    vehiclesLoading: vehicles.isPending,
    vehiclesError: vehicles.isError ? errorMessage(vehicles.error) : "",
    formLoading: profile.isPending || allCities.isPending,
  };
}

/** The vendor's drivers and the "Add driver" form. */
export function useVendorDrivers() {
  const { enabled, cities, vehicles, formLoading } = useDriverChoices();
  const list = useQuery({ ...vendorQueries.drivers(), enabled });
  const create = useMutation(vendorMutations.createDriver());
  const [adding, setAdding] = useState(false);

  return {
    loading: list.isPending,
    error: list.isError ? errorMessage(list.error) : "",
    reload: () => void list.refetch(),
    rows: driverRows(list.data, vehicles),
    fields: driverSpec(cities),
    formLoading,
    adding,
    add: () => setAdding(true),
    close: () => setAdding(false),
    create: async (payload: Row) => create.mutateAsync(driverBody(payload)),
  };
}

/** One driver: details, editing, deactivating, and linking vehicles. */
export function useVendorDriver(id: string) {
  const enabled = useAuthStatus("customer") === "in";
  const record = useQuery({ ...vendorQueries.driver(id), enabled });
  const data: Row = isObj(record.data) ? record.data : {};
  const row = driverRow(data);
  const { cities, vehicles, vehiclesLoading, vehiclesError, formLoading } = useDriverChoices(row.cityId);
  const save = useMutation(vendorMutations.updateDriver(id));
  const deactivate = useMutation(vendorMutations.deactivateDriver(id));
  const link = useMutation(vendorMutations.linkVehicle(id));
  const unlink = useMutation(vendorMutations.unlinkVehicle(id));
  const [action, setAction] = useState<"edit" | "deactivate" | "link" | "unlink" | null>(null);
  const [unlinkTarget, setUnlinkTarget] = useState<LinkedVehicle | null>(null);
  const status = str(data.status) ?? "";
  const fields = driverSpec(cities, { licenseNumber: lastFour(data.licenseNumber), govIdNumber: lastFour(data.govIdNumber) });
  const linked = linkedVehicles(data, vehicles);
  // Only the vendor's own active vehicles that are not linked yet.
  const free = vehicles
    .filter((v) => v.status === "active" && !linked.some((l) => l.id === String(v.id)))
    .map((v) => ({ value: String(v.id), label: cell(v.registrationNumber) }));
  const linkFields: FieldSpec[] = [{ name: "vehicleId", label: "Vehicle", type: "select", required: true, options: free }];

  return {
    loading: record.isPending,
    error: record.isError ? errorMessage(record.error) : "",
    reload: () => void record.refetch(),
    photo: photoOf(record.data),
    empty: Object.keys(data).length === 0,
    name: str(data.fullName) ?? "Driver",
    shown: driverView(data, cities),
    status,
    reason: str(pick(data, ["statusReason", "rejectionReason", "suspensionReason"])),
    warning: licenceWarning(data.licenseExpiry),
    deactivated: status === "deactivated",
    active: status === "active",
    fields,
    formLoading,
    row,
    linked,
    linkFields,
    canLink: free.length > 0,
    vehiclesLoading,
    vehiclesError,
    action,
    open: (next: "edit" | "deactivate" | "link") => {
      unlink.reset();
      setAction(next);
    },
    close: () => setAction(null),
    /** Only what changed is sent; nothing is sent when nothing changed. */
    update: async (payload: Row) => {
      const body = driverBody(payload, initialValues(fields, row));
      if (Object.keys(body).length === 0) return null;
      return save.mutateAsync(body);
    },
    deactivate: async (payload: Row) => deactivate.mutateAsync(payload),
    link: async (payload: Row) => link.mutateAsync(payload),
    unlinkTarget,
    askUnlink: (vehicle: LinkedVehicle) => {
      unlink.reset();
      setUnlinkTarget(vehicle);
      setAction("unlink");
    },
    /** The dialog closes first, so it cannot be confirmed twice. */
    unlink: () => {
      setAction(null);
      if (unlinkTarget) unlink.mutate(unlinkTarget.id);
    },
    unlinking: unlink.isPending,
    unlinkError: unlink.isError ? errorMessage(unlink.error) : "",
  };
}
