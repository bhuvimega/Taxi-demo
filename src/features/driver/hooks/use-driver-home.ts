"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { pretty } from "@/features/admin/utils/rows";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { pick, str } from "@/shared/utils/pick";
import { driverQueries } from "../api/driver.queries";
import { driverLogout, NOT_A_DRIVER } from "../api/driver.service";

/** The signed-in driver's name and status, and logging out. */
export function useDriverHome() {
  const client = useQueryClient();
  const profile = useQuery(driverQueries.profile());
  const code = isApiError(profile.error) ? profile.error.status : 0;
  // The API docs do not describe this answer. NOT CONFIRMED: the names are the ones the vendor's driver records use.
  const status = str(pick(profile.data, ["status"]));

  return {
    loading: profile.isPending,
    // A later reload that fails (e.g. after a photo change) keeps the name and status on screen.
    error: profile.isError && !profile.data ? (code === 403 || code === 404 ? NOT_A_DRIVER : errorMessage(profile.error)) : "",
    reload: () => void profile.refetch(),
    profile: profile.data,
    name: str(pick(profile.data, ["fullName"])) ?? "",
    status: status ?? "",
    statusText: status ? pretty(status) : "",
    logout: () => {
      void driverLogout();
      // Forget this driver's cached data, so the next person on a shared device never sees it.
      client.removeQueries({ queryKey: queryKeys.driver.all });
    },
  };
}
