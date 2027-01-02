"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isObj } from "@/shared/utils/pick";
import { photoQueries } from "../api/photos.queries";
import { photoOf, readPhotoUrl } from "../utils/photo";

/**
 * The signed-in driver's own photo: the profile's `photoUrl` when the API sends it, otherwise GET /me/photo.
 * A profile link that cannot be loaded is replaced by a fresh one from /me/photo, so the profile is left alone.
 */
export function useMyPhoto(profile: unknown) {
  const [stale, setStale] = useState(false);
  const sent = isObj(profile) && "photoUrl" in profile && !stale;
  const mine = useQuery({ ...photoQueries.mine(), enabled: profile !== undefined && !sent });

  return {
    url: sent ? photoOf(profile) : readPhotoUrl(isObj(mine.data) ? mine.data.url : null),
    error: !sent && mine.isError,
    reload: () => (sent ? setStale(true) : void mine.refetch()),
  };
}
