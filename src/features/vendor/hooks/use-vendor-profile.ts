"use client";

import { useQuery } from "@tanstack/react-query";
import { extractRows, cell } from "@/features/admin/utils/rows";
import { vendorView } from "@/features/admin/utils/vendor";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { isObj } from "@/shared/utils/pick";
import { vendorQueries } from "../api/vendor.queries";

const options = (data: unknown) => extractRows(data).map((r) => ({ value: String(r.id), label: cell(r.name) }));

/** The signed-in vendor's own details, with city and vehicle type names instead of ids. */
export function useVendorProfile() {
  const enabled = useAuthStatus("customer") === "in";
  const profile = useQuery({ ...vendorQueries.profile(), enabled });
  const cities = useQuery({ ...vendorQueries.cities(), enabled });
  const categories = useQuery({ ...vendorQueries.vehicleCategories(), enabled });
  const status = isApiError(profile.error) ? profile.error.status : 0;
  const view = vendorView(profile.data, [
    { name: "cityIds", label: "Cities", type: "multi", options: options(cities.data) },
    { name: "vehicleCategoryIds", label: "Vehicle types", type: "multi", options: options(categories.data) },
  ]);

  return {
    loading: profile.isPending,
    error: profile.isError ? errorMessage(profile.error) : "",
    /** The API refused: this number signed in fine, but it is not a vendor. */
    notVendor: status === 403 || status === 404,
    reload: () => void profile.refetch(),
    empty: !isObj(profile.data) || Object.keys(profile.data).length === 0,
    // The internal id means nothing to the vendor; the vendor code is shown instead.
    shown: Object.fromEntries(Object.entries(view).filter(([key]) => key !== "id")),
  };
}
