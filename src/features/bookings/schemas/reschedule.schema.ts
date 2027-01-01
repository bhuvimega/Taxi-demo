import { z } from "zod";

/** "2026-12-24T07:00" (India time) -> "2026-12-24T07:00:00+05:30". */
export const ist = (value: string) => `${value}:00+05:30`;
export const isPast = (value: string) => Date.parse(value) <= Date.now();

/** `staff` = the admin's form, where a reason is required. */
export const rescheduleSchema = (staff: boolean) =>
  z
    .object({
      pickupAt: z
        .string()
        .min(1, "Choose the new date and time.")
        .refine((v) => v === "" || !isPast(ist(v)), "That time has already passed"),
      returnAt: z.string(),
      reason: staff ? z.string().trim().min(1, "Enter the reason.").max(200, "Keep this under 200 characters.") : z.string(),
      keepFare: z.boolean(),
    })
    .refine((v) => !v.returnAt || !v.pickupAt || v.returnAt > v.pickupAt, { path: ["returnAt"], message: "The return must be after the pickup." });
export type RescheduleValues = z.infer<ReturnType<typeof rescheduleSchema>>;

export type RescheduleTimes = { pickupAt: string; returnAt?: string };
export type RescheduleBody = RescheduleTimes & { reason?: string; keepFare?: boolean };
