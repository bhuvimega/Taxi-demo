// Every photo query and change, defined once.
import { mutationOptions, queryOptions, type QueryKey } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import type { AuthScope } from "@/shared/auth/token-store";
import { getMyPhoto, removeMyPhoto, savePhoto } from "./photos.service";

export const photoQueries = {
  mine: () =>
    queryOptions({
      queryKey: queryKeys.driver.photo(),
      queryFn: ({ signal }) => getMyPhoto(signal),
    }),
};

export const photoMutations = {
  /** Add or change a photo, then load the records that show it again. */
  save: (path: string, scope: AuthScope, invalidates: readonly QueryKey[]) =>
    mutationOptions({
      mutationFn: (file: File) => savePhoto(path, file, scope),
      meta: { invalidates },
    }),

  removeMine: (invalidates: readonly QueryKey[]) =>
    mutationOptions({
      mutationFn: () => removeMyPhoto(),
      meta: { invalidates },
    }),
};
