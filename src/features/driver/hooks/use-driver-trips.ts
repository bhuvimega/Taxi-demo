"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuthStatus } from "@/shared/auth/token-store";
import { driverMutations, driverQueries } from "../api/driver.queries";
import { NOT_A_DRIVER, type TripAction } from "../api/driver.service";
import { readTrip, readTrips } from "../utils/trip";
import { recentPosition } from "./use-driver-location";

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
  // The details answer has no pickup, drop, customer or vehicle: those come from the list (same cache, no timer here).
  const list = useQuery({ ...driverQueries.trips(), enabled });
  const listed = state(list).hasData ? readTrips(list.data)?.find((t) => t.reference === reference) : undefined;

  return { ...state(record), trip: readTrip(record.data), listed };
}

/** Sends one step of a trip at a time, and keeps what to say about it. */
export function useDriverTripActions(reference: string) {
  const send = useMutation(driverMutations.tripStep(reference));
  const client = useQueryClient();
  const sent = useRef<Promise<void> | null>(null); // the request on its way, so a double tap sends one
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  /** Rejects when the API refuses, so a form can show the reason. */
  const run = (action: TripAction, done: string, body?: unknown) => {
    if (sent.current) return sent.current;
    setBusy(true);
    setSuccess("");
    setError("");
    // Every step but "confirm" also says where it happened, when that is already known.
    const at = action === "confirm" ? {} : recentPosition();
    sent.current = send
      .mutateAsync({ action, body: "latitude" in at ? { ...(body as object), ...at } : body })
      .then(
        () => setSuccess(done),
        (e: unknown) => {
          setError(errorMessage(e));
          // A refusal may mean the trip has moved on.
          void client.invalidateQueries({ queryKey: queryKeys.driver.trips() });
          throw e;
        },
      )
      .finally(() => {
        send.reset(); // drops what was sent
        sent.current = null;
        setBusy(false);
      });
    return sent.current;
  };

  return { run, busy, success, error, clear: () => setError("") };
}

const startSchema = z.object({
  otp: z.string().regex(/^\d{4}$/, "Enter the 4-digit code"),
  odometerKm: z
    .string()
    .trim()
    .min(1, "Required")
    .refine((v) => Number(v) >= 0, "Enter the reading in km")
    .transform(Number),
});

/** The start form: the customer's code and the odometer. The code is cleared as soon as it has been sent. */
export function useStartTripForm(onSubmit: (body: { otp: string; odometerKm: number }) => Promise<unknown>) {
  const form = useForm({ resolver: zodResolver(startSchema), defaultValues: { otp: "", odometerKm: "" } });

  return {
    control: form.control,
    busy: form.formState.isSubmitting,
    apiError: form.formState.errors.root?.server?.message ?? "",
    submit: form.handleSubmit(async (body) => {
      try {
        await onSubmit(body);
      } catch (err) {
        form.setError("root.server", { message: errorMessage(err) });
      } finally {
        form.resetField("otp");
      }
    }),
  };
}
