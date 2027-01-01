"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { isObj } from "@/shared/utils/pick";
import { useCreateBooking } from "./use-bookings";
import { useCoupon } from "./use-coupon";
import { passengerSchema, toBookingInput, type PassengerValues } from "../schemas/passenger.schema";
import { forgetIdempotencyKey, idempotencyKeyFor, isDefiniteRefusal } from "../utils/idempotency";
import { codeMessage, errorCode, readBooking } from "../utils/read-booking";

/** A refusal that is about the coupon, going by the API's code or words. */
const ABOUT_COUPON = /coupon|promo|discount code/i;

/** Creates the booking from a quote (with a retry-safe Idempotency-Key), then opens the payment page. */
export function usePassengerForm(quoteId: string, vehicleCategoryId: string) {
  const router = useRouter();
  const create = useCreateBooking();
  const [notice, setNotice] = useState("");
  // The way out offered under a failed booking: "trips" when it may exist, "search" when it was refused.
  const [next, setNext] = useState<"trips" | "search" | null>(null);
  const coupon = useCoupon(quoteId, vehicleCategoryId);
  const [blocked, setBlocked] = useState(""); // the code the failure below is about

  const form = useForm<PassengerValues>({
    resolver: zodResolver(passengerSchema),
    defaultValues: { passengerName: "", passengerMobile: "", passengerEmail: "", specialNotes: "", acceptTerms: false },
  });

  async function createBooking(values: PassengerValues) {
    setNotice("");
    setNext(null);
    setBlocked("");
    const code = coupon.applied?.code;
    // Only an accepted code is sent. It is part of the request, so adding or removing it gives a new Idempotency-Key.
    const input = { ...toBookingInput(quoteId, vehicleCategoryId, values), ...(code ? { couponCodes: [code] } : {}) };
    try {
      // The same signed-in customer + quote + car + details always get the same key (see utils/idempotency.ts).
      const idempotencyKey = await idempotencyKeyFor(quoteId, vehicleCategoryId, input);
      const data = await create.mutateAsync({ input, idempotencyKey });
      const reference = readBooking(data).reference;
      if (reference) return router.push(`/pay/${encodeURIComponent(reference)}`);
      setNotice("Booked, but the reference was not found in the answer. Open My Trips to continue.");
      if (isObj(data)) console.info("[book] answer fields:", Object.keys(data));
    } catch (e) {
      // A network problem, a timeout, a server error or a conflict (409) may mean the booking exists: keep the key,
      // so a retry returns the same booking. Only a clear refusal (other 4xx) lets a new attempt start fresh.
      if (isApiError(e) && isDefiniteRefusal(e.status)) void forgetIdempotencyKey(quoteId, vehicleCategoryId);
      // The account has no name to use: ask for one on the field itself.
      if (errorCode(e) === "PASSENGER_NAME_REQUIRED") return form.setError("passengerName", { message: "Enter the passenger's name." }, { shouldFocus: true });
      // May be booked: conflict, server error, timeout (408) or no answer at all (status 0).
      const maybeBooked = isApiError(e) && (e.status === 0 || e.status === 408 || e.status === 409 || e.status >= 500);
      if (isApiError(e)) setNext(maybeBooked ? "trips" : "search");
      // The coupon was the problem: say so in the API's words and offer to book without it.
      if (code && isApiError(e) && e.status >= 400 && e.status < 500 && ABOUT_COUPON.test(`${errorCode(e) ?? ""} ${e.message}`)) {
        setBlocked(code);
        setNext(null);
        return setNotice(errorMessage(e));
      }
      setNotice(
        isApiError(e) && e.status === 409
          ? "This booking may already exist. Please check My Trips before trying again."
          : maybeBooked
            ? "We could not confirm your booking. Please check My Trips before trying again."
            : (codeMessage(e) ?? errorMessage(e)),
      );
      // The quote is gone: the page reads it again and shows its "no longer available" state.
      if (["QUOTE_EXPIRED", "QUOTE_NOT_FOUND"].includes(errorCode(e) ?? "")) router.refresh();
    }
  }

  return {
    control: form.control,
    submit: form.handleSubmit(createBooking),
    busy: create.isPending,
    // A coupon failure is no longer shown once that code has been removed or replaced.
    notice: blocked && coupon.applied?.code !== blocked ? "" : notice,
    next,
    coupon,
    couponBlocked: blocked !== "" && coupon.applied?.code === blocked,
  };
}
