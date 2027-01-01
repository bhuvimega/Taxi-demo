import { z } from "zod";
import { PATTERNS } from "@/config/validation";
import { normalizeReference } from "@/features/trips/utils/bookings";

/** Shows the shape of a reference. Only an example: it is never filled in or looked up by itself. */
export const EXAMPLE_REFERENCE = "GCX-7KQ4M2";

/** The Track ride box: any spacing or case is accepted, then it must look like a booking reference. */
export const trackSchema = z.object({
  reference: z
    .string()
    .transform(normalizeReference)
    .pipe(
      z
        .string()
        .min(1, "Enter your booking reference.")
        .regex(PATTERNS.trackReference, `That doesn't look like a booking reference. It looks like ${EXAMPLE_REFERENCE}.`),
    ),
});
export type TrackInput = z.input<typeof trackSchema>;
export type TrackValues = z.output<typeof trackSchema>;
