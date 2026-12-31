"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BOOKING_STATUSES } from "@/config/statuses";
import { useBooking } from "@/features/bookings";
import { codeMessage, isPaidStatus } from "@/features/bookings/utils/read-booking";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import type { RazorpayResponse } from "../types/payment.types";
import { razorpayKeyProblem, readOrder } from "../utils/read-order";
import { loadCheckout } from "../utils/razorpay";
import {
  clearPaymentPending,
  markPaymentPending,
  notifyPendingChanged,
  pendingState,
  subscribePending,
} from "../utils/pending-payment";
import { useStartPayment, useVerifyPayment } from "./use-payment";

/** While a payment waits for the API, the booking is asked again this often. */
const CHECK_EVERY_MS = 4000;

/**
 * Pay for a booking. Order of events:
 *  1. our server asks the API to create the Razorpay order
 *  2. the customer pays inside Razorpay's own window
 *  3. we send the proof to the API, which checks the signature. ONLY that answer makes the booking paid.
 */
export function usePayBooking(reference: string) {
  const booking = useBooking(reference);
  const start = useStartPayment();
  const verify = useVerifyPayment();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [debug, setDebug] = useState<unknown>(null);
  const [unconfirmed, setUnconfirmed] = useState(false); // Razorpay took the payment but verify failed
  // Set at once (state would only change after the next render), so a quick double click cannot start two orders.
  const inFlight = useRef(false);
  const release = () => {
    inFlight.current = false;
    setBusy(false);
  };

  const status = booking.data?.status;
  // A missing or unrecognised status is never treated as paid.
  const known = BOOKING_STATUSES.some((s) => s === status);
  const paid = isPaidStatus(status); // "payment_confirmed" or later, and only because the API said so
  const unreadable = booking.data !== undefined && !known;

  // Paid in Razorpay but not yet confirmed by the API: wait here, and never offer a second order.
  const pending = useSyncExternalStore(subscribePending, () => pendingState(reference), () => "none" as const);
  const confirming = pending === "pending" && status === "pending_payment";
  const earlierUnconfirmed = pending === "expired" && status === "pending_payment";

  // The API shows the booking past "pending_payment": the wait is over.
  useEffect(() => {
    if (known && status !== "pending_payment") clearPaymentPending(reference);
  }, [known, status, reference]);

  // While waiting, ask the API again every few seconds. The booking only changes when the API's answer does.
  const { refetch } = booking;
  useEffect(() => {
    if (!confirming) return;
    const id = setInterval(() => {
      void refetch();
      notifyPendingChanged(); // lets an expired wait end
    }, CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, [confirming, refetch]);

  async function pay() {
    // Never a second order while a payment waits for the API (this also covers reloads and other tabs).
    if (inFlight.current || pendingState(reference) === "pending") return;
    inFlight.current = true;
    if (pendingState(reference) === "expired") clearPaymentPending(reference); // the customer was warned on screen
    setMessage("");
    setDebug(null);
    setBusy(true);

    let started: unknown;
    try {
      started = await start.mutateAsync(reference);
    } catch (e) {
      release();
      // A conflict means the booking has changed: read it again so the screen follows.
      if (isApiError(e) && e.status === 409) void booking.refetch();
      return setMessage(
        codeMessage(e) ??
          (isApiError(e) && e.status >= 500
            ? "Online payment is unavailable right now. Your booking is saved. You can pay later from My Trips."
            : errorMessage(e)),
      );
    }
    const order = readOrder(started);
    if (!order.orderId || !order.keyId) {
      release();
      // The raw answer is only shown while developing; customers never see API internals.
      if (process.env.NODE_ENV !== "production") setDebug(started);
      return setMessage(
        `The payment was created, but the order id or Razorpay key was not found in the answer.${process.env.NODE_ENV !== "production" ? " See the details below." : " Please contact support."}`,
      );
    }
    const keyProblem = razorpayKeyProblem(order.keyId);
    if (keyProblem) {
      release();
      return setMessage(
        keyProblem === "test-key-in-production"
          ? "Online payment is not available right now. Please contact support."
          : "The payment could not be started because the payment key is not valid. Please contact support.",
      );
    }
    if (!(await loadCheckout()) || !window.Razorpay) {
      release();
      return setMessage(
        "Could not load the Razorpay payment window. Check your connection and try again.",
      );
    }

    const checkout = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      ...(order.amount ? { amount: order.amount } : {}),
      currency: order.currency,
      name: "GoCabxi",
      description: `Booking ${reference}`,
      handler: async (r: RazorpayResponse) => {
        // Razorpay reports a payment, so money may have left the account. From now until the API confirms (or the wait
        // runs out) no new order can be started. This is NOT "paid": only the API's booking status says that.
        markPaymentPending(reference);
        setMessage(""); // a failed try in the same window must not stay on screen
        // Verify needs all three values from Razorpay. With one missing nothing is sent: the API could not check it.
        if (!r.razorpay_order_id || !r.razorpay_payment_id || !r.razorpay_signature) {
          setMessage("We could not confirm your payment. If money was taken, it will be matched to your booking shortly.");
          setUnconfirmed(true);
          void booking.refetch();
          release();
          return;
        }
        try {
          await verify.mutateAsync({
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          });
        } catch (e) {
          setMessage(
            // No answer or a server error: the payment may well have gone through, so never ask to "try again".
            isApiError(e) && (e.status === 0 || e.status >= 500)
              ? "We couldn't confirm your payment yet. If money was taken from your account, please do not pay again. Check My Trips in a few minutes, or contact support."
              : (codeMessage(e) ??
                  errorMessage(
                    e,
                    "We could not confirm your payment. If money was taken, it will be matched to your booking shortly.",
                  )),
          );
          setUnconfirmed(true);
          void booking.refetch();
        }
        release();
      },
      modal: {
        ondismiss: () => {
          release();
          setMessage(
            "You haven't completed the payment. Your booking is still pending payment.",
          );
        },
      },
    });
    checkout.on("payment.failed", () => {
      release();
      setMessage("Your payment could not be completed. Your booking has not been confirmed.");
    });
    checkout.open();
  }

  return { booking, paid, confirming, earlierUnconfirmed, unreadable, unconfirmed, busy, message, debug, pay };
}
