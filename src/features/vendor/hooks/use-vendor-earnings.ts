"use client";

import { useSearchParams } from "next/navigation";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { vendorQueries } from "../api/vendor.queries";
import { readRecords, readSettlement } from "../utils/earnings";

/** The statuses GET /vendor/earnings accepts; "" asks for all. */
export const EARNING_STATUSES = ["", "pending", "on_hold", "in_settlement", "settled"];

const state = (query: UseQueryResult<unknown>) => ({
  loading: query.isPending,
  error: query.isError ? errorMessage(query.error) : "",
  reload: () => void query.refetch(),
});

/** The earnings list and the chosen status. */
export function useVendorEarnings() {
  const enabled = useAuthStatus("customer") === "in";
  // The filter is kept in the URL (?status=pending), like the offers tab.
  const asked = useSearchParams().get("status") ?? "";
  const status = EARNING_STATUSES.includes(asked) ? asked : "";
  const setStatus = (next: string) => window.history.replaceState(null, "", next ? `?status=${next}` : window.location.pathname);
  const list = useQuery({ ...vendorQueries.earnings(status), enabled });

  return { ...state(list), ...readRecords(list.data), status, setStatus };
}

export function useVendorSettlements() {
  const enabled = useAuthStatus("customer") === "in";
  const list = useQuery({ ...vendorQueries.settlements(), enabled });

  return { ...state(list), ...readRecords(list.data) };
}

export function useVendorSettlement(reference: string) {
  const enabled = useAuthStatus("customer") === "in";
  const record = useQuery({ ...vendorQueries.settlement(reference), enabled });

  return { ...state(record), data: readSettlement(record.data) };
}
