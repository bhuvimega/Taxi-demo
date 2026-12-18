"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEMO_REFERENCE,
  findBooking,
  normalizeReference,
} from "@/features/trips/utils/bookings";
import {
  useNow,
  useStoredBookings,
} from "@/features/trips/hooks/use-stored-bookings";
import {
  trackSchema,
  type TrackInput,
  type TrackValues,
} from "../schemas/track.schema";

/** Live API references look like GCX-757NSF. Demo references have no "GCX-" prefix. */
const isLiveReference = (reference: string) => reference.startsWith("GCX-");

/** Track ride (react-hook-form + zod): the reference box (pre-filled from ?ref=), its check, and the booking it finds. */
export function useTrackBooking() {
  const initial = useSearchParams().get("ref") ?? ""; // /track-ride?ref=GCX123456
  const router = useRouter();
  // The reference being shown. A live one is not looked up in this browser: it opens its own page on submit.
  const [queried, setQueried] = useState(() => {
    const reference = normalizeReference(initial);
    return isLiveReference(reference) ? "" : reference;
  });

  const form = useForm<TrackInput, unknown, TrackValues>({
    resolver: zodResolver(trackSchema),
    defaultValues: { reference: initial },
  });

  const bookings = useStoredBookings();
  const now = useNow(); // 0 until the page is running in the browser

  const booking =
    queried && now > 0 ? findBooking(bookings, queried, now) : undefined;
  const notFound = queried !== "" && now > 0 && !booking;

  /** Shows the demo booking, for visitors who have none of their own. */
  const trySample = () => {
    form.setValue("reference", DEMO_REFERENCE);
    form.clearErrors();
    setQueried(DEMO_REFERENCE);
  };

  return {
    control: form.control,
    submit: form.handleSubmit(({ reference }) => {
      // The live trip page asks for sign-in if needed, then loads the booking from the API.
      if (isLiveReference(reference))
        router.push(`/customer/live-trips/${encodeURIComponent(reference)}`);
      else setQueried(reference);
    }),
    trySample,
    queried,
    booking,
    notFound,
    now,
  };
}
