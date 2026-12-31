"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { extractRows, type Row } from "@/features/admin/utils/rows";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { isObj, num, pick } from "@/shared/utils/pick";
import { vendorQueries } from "../api/vendor.queries";
import { isOpen, readOffer } from "../utils/offer";
import { useNow } from "./use-vendor-offers";

/** An answer we can count. Anything else must not be shown as 0. */
const isList = (data: unknown) => Array.isArray(data) || (isObj(data) && ["items", "data", "results", "rows"].some((key) => Array.isArray(data[key])));

/** The API's full count, when it sends one. The docs show no paging on the vendor lists, so these names are guesses. */
const totalOf = (data: unknown) => num(pick(data, ["total", "totalCount", "meta.total", "pagination.total"]));

/** The answer holds only some of the rows. */
const isPartial = (data: unknown, rows: number) =>
  (totalOf(data) ?? 0) > rows || Boolean(pick(data, ["hasMore", "meta.hasMore", "nextCursor", "meta.nextCursor"])) || (num(pick(data, ["totalPages", "meta.totalPages", "pagination.totalPages"])) ?? 0) > 1;

/**
 * One card's number: still loading, the API's message, or how many of the rows `count` keeps.
 * When only some rows came, the API's total is used if it counts the same thing (`totalFits`);
 * otherwise the number is "at least" (2+), and nothing is shown rather than "0+".
 */
function toCount(list: UseQueryResult<unknown>, count: (rows: Row[]) => number, totalFits = false) {
  const rows = extractRows(list.data);
  const found = count(rows);
  const partial = isPartial(list.data, rows.length);
  const total = totalFits ? totalOf(list.data) : null;
  return {
    loading: list.isPending,
    error: list.isLoadingError ? errorMessage(list.error) : "",
    value: !isList(list.data) ? null : !partial ? found : (total ?? (found > 0 ? `${found}+` : null)),
    reload: () => void list.refetch(),
  };
}

const active = (rows: Row[]) => rows.filter((r) => r.status === "active").length;

/** The dashboard's counts and the newest offers still waiting for an answer. */
export function useVendorDashboard() {
  const enabled = useAuthStatus("customer") === "in";
  const offered = useQuery({ ...vendorQueries.offers("offered"), enabled });
  const accepted = useQuery({ ...vendorQueries.offers("accepted"), enabled });
  const vehicles = useQuery({ ...vendorQueries.vehicles(), enabled });
  const drivers = useQuery({ ...vendorQueries.drivers(), enabled });
  const offers = extractRows(offered.data).map(readOffer);
  const now = useNow(offers.some((o) => o.deadline !== null));
  const open = offers.filter((o) => isOpen(o, now)).sort((a, b) => b.offeredAt - a.offeredAt);

  return {
    newOffers: toCount(offered, () => open.length, true),
    needsDriver: toCount(accepted, (rows) => rows.map(readOffer).filter((o) => o.status === "accepted" && !o.assignment.assigned && !o.started).length),
    vehicles: toCount(vehicles, active),
    drivers: toCount(drivers, active),
    latest: open.slice(0, 5),
    now,
  };
}
