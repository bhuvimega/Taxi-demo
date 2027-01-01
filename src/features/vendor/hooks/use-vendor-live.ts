"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthStatus } from "@/shared/auth/token-store";
import { vendorQueries } from "../api/vendor.queries";

/** How often the list is read again. The query library pauses the interval while the tab is hidden. */
const REFRESH_MS = 30_000;

export function useVendorLiveTrips() {
  const enabled = useAuthStatus("customer") === "in";
  return useQuery({ ...vendorQueries.live(), enabled, refetchInterval: REFRESH_MS });
}
