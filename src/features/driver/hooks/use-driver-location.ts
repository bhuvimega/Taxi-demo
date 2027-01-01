"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { isApiError } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuthStatus } from "@/shared/auth/token-store";
import { driverMutations, driverQueries } from "../api/driver.queries";
import { toPoint, type LocationPoint } from "../utils/location";
import { readTrip, readTrips } from "../utils/trip";

/** At most one send in this time. */
const SEND_MS = 30_000;
/** The least time between two positions kept for sending. */
const POINT_MS = 10_000;
/** The most points one request takes, and the most kept for later. */
const MAX_POINTS = 100;
/** A position older than this is not sent with a trip step. */
const RECENT_MS = 60_000;

/** The list sends the booking's status: these may be on a trip. The trip's own status decides. */
const CANDIDATES = ["trip_started", "driver_reached", "driver_assigned"];
/** The trip statuses the API takes locations for, the one to share first. */
const SHARING = ["started", "arrived", "en_route"];

type State = {
  /** The one trip being shared for, "" = none. */
  reference: string;
  /** What the browser says. "unknown" until it has answered. */
  permission: "unknown" | PermissionState;
  asked: boolean;
  refused: boolean;
  watching: boolean;
  fixed: boolean; // the watch has given a position
  failed: boolean; // the last send did not get through
  /** "reference:status" the API would not take locations for. */
  blocked: string[];
};

const START: State = { reference: "", permission: "unknown", asked: false, refused: false, watching: false, fixed: false, failed: false, blocked: [] };

const useStore = create<State>()(() => START);

// Positions stay in memory only.
let last: { latitude: number; longitude: number; at: number } | null = null;
let buffer: LocationPoint[] = [];
let trip = 0; // changes when the points belong to nobody any more
let sentAt = 0;
let addedAt = 0; // when the last point was put in the buffer, 0 = none yet
let sending = false;

function record(position: GeolocationPosition) {
  const point = toPoint(position);
  if (point) last = { latitude: point.latitude, longitude: point.longitude, at: Date.now() };
  return point;
}

const refusedBy = (error: GeolocationPositionError) => error.code === 1; // PERMISSION_DENIED

/** Shows the browser's permission question. Nothing waits for the answer. */
export function askForLocation() {
  if (!navigator.geolocation) return useStore.setState({ asked: true, refused: true });
  useStore.setState({ asked: true, refused: false });
  navigator.geolocation.getCurrentPosition(record, (error) => {
    if (refusedBy(error)) useStore.setState({ refused: true });
  });
}

/** The position to add to a trip step, or nothing when there is no recent one. */
export const recentPosition = () => (last && Date.now() - last.at <= RECENT_MS ? { latitude: last.latitude, longitude: last.longitude } : {});

const subscribeVisible = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

/** Runs for the whole signed-in app: finds the trip that is on, and shares the position for it. */
export function useLocationSharing() {
  const enabled = useAuthStatus("driver") === "in";
  const client = useQueryClient();
  const { mutateAsync } = useMutation(driverMutations.location());
  const visible = useSyncExternalStore(subscribeVisible, () => document.visibilityState === "visible", () => false);
  const { permission, asked, refused, blocked } = useStore();

  const list = useQuery({ ...driverQueries.trips(), enabled });
  const candidates = (readTrips(list.data) ?? []).filter((t) => t.reference && CANDIDATES.includes(t.status));
  const details = useQueries({ queries: candidates.map((t) => ({ ...driverQueries.trip(t.reference), enabled })) });
  const active = candidates
    .flatMap((t, i) => {
      const d = details[i];
      const code = isApiError(d.error) ? d.error.status : 0;
      const status = code === 403 || code === 404 || d.data === undefined ? "" : readTrip(d.data).status;
      return SHARING.includes(status) && !blocked.includes(`${t.reference}:${status}`) ? [{ reference: t.reference, status }] : [];
    })
    .sort((a, b) => SHARING.indexOf(a.status) - SHARING.indexOf(b.status))[0];
  const reference = active?.reference ?? "";
  const status = useRef("");
  const watching = Boolean(reference) && visible && !refused && (permission === "granted" || (asked && permission !== "denied"));

  useEffect(() => {
    status.current = active?.status ?? "";
  });

  // The browser's answer, and any change made in its settings.
  useEffect(() => {
    let result: PermissionStatus | null = null;
    let gone = false;
    const unknown = () => useStore.setState({ permission: "prompt" });
    if (!navigator.permissions) unknown();
    else
      navigator.permissions.query({ name: "geolocation" }).then((p) => {
        if (gone) return;
        result = p;
        useStore.setState({ permission: p.state });
        p.onchange = () => useStore.setState({ permission: p.state, refused: false });
      }, unknown);
    return () => {
      gone = true;
      if (result) result.onchange = null;
      // The portal is closing or the driver has logged out: forget everything.
      last = null;
      useStore.setState(START);
    };
  }, []);

  // Points are for one trip: they go when it ends, changes or the portal closes.
  useEffect(() => {
    useStore.setState({ reference, failed: false });
    return () => {
      buffer = [];
      addedAt = 0;
      trip += 1;
    };
  }, [reference]);

  useEffect(() => {
    if (!watching || !navigator.geolocation) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const schedule = () => {
      if (stopped || timer !== undefined || buffer.length === 0) return;
      timer = setTimeout(send, Math.max(0, sentAt + SEND_MS - Date.now()));
    };

    function send() {
      timer = undefined;
      if (sending || buffer.length === 0) return;
      const points = buffer;
      const of = trip;
      const key = `${reference}:${status.current}`;
      buffer = [];
      sending = true;
      sentAt = Date.now();
      mutateAsync({ reference, points })
        .then(
          () => useStore.setState({ failed: false }),
          (e: unknown) => {
            if (of !== trip) return;
            const code = isApiError(e) ? e.status : 0;
            if (code === 409 || code === 404) {
              // Not on the road any more: stop, and read the trip once.
              buffer = [];
              useStore.setState((s) => ({ blocked: [...s.blocked, key] }));
              void client.invalidateQueries({ queryKey: queryKeys.driver.trip(reference), exact: true });
            } else {
              // No answer or a server error: keep them for next time. Any other refusal: they are dropped.
              if (code < 400 || code >= 500) buffer = [...points, ...buffer].slice(-MAX_POINTS);
              useStore.setState({ failed: true }); // not claimed as shared until a send gets through
            }
          },
        )
        .finally(() => {
          sending = false;
          schedule();
        });
    }

    useStore.setState({ watching: true });
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const point = record(position);
        if (!point) return;
        if (Date.now() - addedAt >= POINT_MS) {
          buffer = [...buffer, point].slice(-MAX_POINTS);
          addedAt = Date.now();
        }
        useStore.setState({ fixed: true });
        schedule();
      },
      (error) => useStore.setState(refusedBy(error) ? { refused: true, fixed: false } : { fixed: false }),
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
    schedule(); // anything left from before the page was hidden

    return () => {
      stopped = true;
      navigator.geolocation.clearWatch(watch);
      clearTimeout(timer);
      useStore.setState({ watching: false, fixed: false });
    };
  }, [watching, reference, mutateAsync, client]);
}

/** What one trip's screen says about its location; null unless it is the trip being shared for. */
export function useLocationStatus(reference: string) {
  const s = useStore();
  if (s.reference !== reference) return null;
  const off = s.refused || s.permission === "denied";

  return {
    text: off
      ? "Location is off. Turn it on in your browser settings."
      : s.watching && s.fixed && !s.failed
        ? "Sharing your location"
        : s.asked || s.permission === "granted"
          ? "Waiting for location..."
          : "",
    canAsk: s.permission === "prompt" && (!s.asked || s.refused),
  };
}
