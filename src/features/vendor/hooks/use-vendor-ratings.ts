"use client";

import { useForm, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { cell, extractRows } from "@/features/admin/utils/rows";
import { vendorRatings } from "@/features/bookings/utils/rating";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { vendorQueries } from "../api/vendor.queries";

/** The vendor's ratings, for all drivers or the chosen one. */
export function useVendorRatings() {
  const enabled = useAuthStatus("customer") === "in";
  const filters = useForm({ defaultValues: { driverId: "" } });
  const driverId = useWatch({ control: filters.control, name: "driverId" });
  const list = useQuery({ ...vendorQueries.ratings(driverId), enabled });
  const drivers = useQuery({ ...vendorQueries.drivers(), enabled });

  return {
    loading: list.isPending,
    error: list.isError ? errorMessage(list.error) : "",
    reload: () => void list.refetch(),
    ...vendorRatings(list.data),
    control: filters.control,
    drivers: extractRows(drivers.data).map((d) => ({ value: String(d.id), label: cell(d.fullName) })),
  };
}
