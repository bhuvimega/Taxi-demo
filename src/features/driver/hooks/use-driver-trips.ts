"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { driverQueries } from "../api/driver.queries";
import { NOT_A_DRIVER } from "../api/driver.service";
import { readTrip, readTrips } from "../utils/trip";

/** How often the open list is asked for again. */
const REFRESH_MS = 45_000;

function state(query: UseQueryResult<unknown>) {
  const code = isApiError(query.error) ? query.error.status : 0;
  const refused = code === 403 || code === 404;
  return {
    loading: query.isPending,
    error: query.isError ? (refused ? NOT_A_DRIVER : errorMessage(query.error)) : "",
    /** After a refusal nothing read earlier is shown. A passing error keeps it on screen. */
    hasData: !refused && query.data !== undefined,
    reload: () => void query.refetch(),
  };
}

/** The driver's trips. */
export function useDriverTrips() {
  const enabled = useAuthStatus("driver") === "in";
  // The query library pauses the interval while the tab is hidden.
  const list = useQuery({ ...driverQueries.trips(), enabled, refetchInterval: REFRESH_MS });

  return { ...state(list), trips: readTrips(list.data) };
}

export function useDriverTrip(reference: string) {
  const enabled = useAuthStatus("driver") === "in";
  const record = useQuery({ ...driverQueries.trip(reference), enabled });

  return { ...state(record), trip: readTrip(record.data) };
}
