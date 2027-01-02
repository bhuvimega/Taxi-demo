"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { initialValues } from "@/features/admin/schemas/form";
import { extractRows, cell, type Row } from "@/features/admin/utils/rows";
import { vendorRow } from "@/features/admin/utils/vendor";
import { photoOf } from "@/features/photos/utils/photo";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { isObj, pick, str } from "@/shared/utils/pick";
import { vendorMutations, vendorQueries } from "../api/vendor.queries";
import { vehicleSpec } from "../schemas/vehicle-specs";
import { vehicleBody, vehicleRow, vehicleRows, vehicleView } from "../utils/vehicle";

/** The vehicle form's boxes. The choices are the vehicle types this vendor serves (`current` stays listed when editing). */
function useVehicleForm(current?: unknown) {
  const enabled = useAuthStatus("customer") === "in";
  const profile = useQuery({ ...vendorQueries.profile(), enabled });
  const categories = useQuery({ ...vendorQueries.vehicleCategories(), enabled });
  const types = extractRows(categories.data);
  const own = vendorRow(profile.data).vehicleCategoryIds as string[];
  const options = types
    .filter((t) => own.includes(String(t.id)) || String(t.id) === current)
    .map((t) => ({ value: String(t.id), label: cell(t.name) }));
  return { enabled, types, fields: vehicleSpec(options), formLoading: profile.isPending || categories.isPending };
}

/** The vendor's vehicles and the "Add vehicle" form. */
export function useVendorVehicles() {
  const { enabled, types, fields, formLoading } = useVehicleForm();
  const list = useQuery({ ...vendorQueries.vehicles(), enabled });
  const create = useMutation(vendorMutations.createVehicle());
  const [adding, setAdding] = useState(false);

  return {
    loading: list.isPending,
    error: list.isError ? errorMessage(list.error) : "",
    reload: () => void list.refetch(),
    rows: vehicleRows(extractRows(list.data), types),
    fields,
    formLoading,
    adding,
    add: () => setAdding(true),
    close: () => setAdding(false),
    create: async (payload: Row) => create.mutateAsync(vehicleBody(payload)),
  };
}

/** One vehicle: its details, editing it, taking it off the road and deactivating it. */
export function useVendorVehicle(id: string) {
  const enabled = useAuthStatus("customer") === "in";
  const record = useQuery({ ...vendorQueries.vehicle(id), enabled });
  const data: Row = isObj(record.data) ? record.data : {};
  const row = vehicleRow(data);
  const { types, fields, formLoading } = useVehicleForm(row.vehicleCategoryId);
  const save = useMutation(vendorMutations.updateVehicle(id));
  const road = useMutation(vendorMutations.updateVehicle(id));
  const deactivate = useMutation(vendorMutations.deactivateVehicle(id));
  const [action, setAction] = useState<"edit" | "deactivate" | null>(null);
  const status = str(data.status) ?? "";
  const inMaintenance = data.inMaintenance === true;

  return {
    loading: record.isPending,
    error: record.isError ? errorMessage(record.error) : "",
    reload: () => void record.refetch(),
    photo: photoOf(record.data),
    empty: Object.keys(data).length === 0,
    name: str(data.registrationNumber) ?? "Vehicle",
    shown: vehicleView(data, types),
    status,
    reason: str(pick(data, ["statusReason", "rejectionReason", "suspensionReason"])),
    inMaintenance,
    deactivated: status === "deactivated",
    fields,
    formLoading,
    row,
    action,
    open: (next: "edit" | "deactivate") => {
      road.reset();
      setAction(next);
    },
    close: () => setAction(null),
    /** Only what changed is sent; nothing is sent when nothing changed. */
    update: async (payload: Row) => {
      const body = vehicleBody(payload, initialValues(fields, row));
      if (Object.keys(body).length === 0) return null;
      return save.mutateAsync(body);
    },
    toggleRoad: () => road.mutate({ inMaintenance: !inMaintenance }),
    busy: road.isPending,
    roadError: road.isError ? errorMessage(road.error) : "",
    deactivate: async (payload: Row) => deactivate.mutateAsync(payload),
  };
}
