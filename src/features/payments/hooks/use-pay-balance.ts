"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFinalFare, usePayments } from "@/features/bookings/hooks/use-bookings";
import { codeMessage, errorCode } from "@/features/bookings/utils/read-booking";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { get } from "@/shared/utils/pick";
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

/** While a payment waits for the API, the final fare is asked again this often. */
const CHECK_EVERY_MS = 4000;

const UNCONFIRMED =
  "We couldn't confirm your payment yet. If money was taken from your account, please do not pay again. Check My Trips in a few minutes, or contact support.";

/** The booking payment's messages, except where they tell the customer to search again. */
const balanceMessage = (e: unknown) => (errorCode(e) === "PICKUP_TIME_PASSED" ? "That time has already passed" : codeMessage(e));

/**
 * Pay what is still due after the trip. The same steps and protections as usePayBooking, but the booking status does not
 * change: the final fare says when nothing is due any more.
 */
export function usePayBalance(reference: string) {
  const fare = useFinalFare(reference);
  const payments = usePayments(reference);
  const start = useStartPayment();
  const verify = useVerifyPayment();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false); // the API verified the payment
  // Set at once (state would only change after the next render), so a quick double click cannot start two orders.
  const inFlight = useRef(false);
  const release = () => {
    inFlight.current = false;
    setBusy(false);
  };

  // Its own mark: the booking's one is cleared as soon as the booking is past "pending_payment".
  const slot = `${reference}:balance`;
  const pending = useSyncExternalStore(subscribePending, () => pendingState(slot), () => "none" as const);
  const due = fare.data?.due ?? null;
  const settled = due !== null && due <= 0;
  const confirming = pending === "pending" && !settled && !done;
  const earlierUnconfirmed = pending === "expired" && !settled && !done;

  useEffect(() => {
    if (settled) clearPaymentPending(slot);
  }, [settled, slot]);

  const { refetch: refetchFare } = fare;
  const { refetch: refetchPayments } = payments;
  const recheck = () => {
    void refetchFare();
    void refetchPayments();
  };

  useEffect(() => {
    if (!confirming) return;
    const id = setInterval(() => {
      void refetchFare();
      notifyPendingChanged(); // lets an expired wait end
    }, CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, [confirming, refetchFare]);

  async function pay() {
    // Never a second order while a payment waits for the API (this also covers reloads and other tabs).
    if (inFlight.current || pendingState(slot) === "pending") return;
    inFlight.current = true;
    if (pendingState(slot) === "expired") clearPaymentPending(slot); // the customer was warned on screen
    setMessage("");
    setBusy(true);

    let started: unknown;
    try {
      started = await start.mutateAsync(reference);
    } catch (e) {
      release();
      // A conflict means the booking has changed: read it again so the screen follows.
      if (isApiError(e) && e.status === 409) recheck();
      return setMessage(
        errorCode(e) === "NOTHING_DUE"
          ? "Nothing is due"
          : (balanceMessage(e) ??
              (isApiError(e) && e.status >= 500 ? "Online payment is unavailable right now. Please try again later." : errorMessage(e))),
      );
    }
    const order = readOrder(started);
    if (!order.orderId || !order.keyId || !order.amount) {
      release();
      return setMessage("The payment could not be started. Please contact support.");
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
      return setMessage("Could not load the Razorpay payment window. Check your connection and try again.");
    }

    const checkout = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount, // paise
      currency: order.currency,
      name: "GoCabxi",
      description: `Balance for booking ${reference}`,
      handler: async (r: RazorpayResponse) => {
        // Money may have left the account: from now no new order can be started until the API says otherwise.
        markPaymentPending(slot);
        setMessage("");
        // Verify needs all three values from Razorpay. With one missing nothing is sent: the API could not check it.
        if (!r.razorpay_order_id || !r.razorpay_payment_id || !r.razorpay_signature) {
          setMessage(UNCONFIRMED);
          recheck();
          release();
          return;
        }
        try {
          const answer = await verify.mutateAsync({
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          });
          if (get(answer, "payment.status") === "paid") setDone(true);
          else setMessage(UNCONFIRMED);
        } catch (e) {
          setMessage(isApiError(e) && (e.status === 0 || e.status >= 500) ? UNCONFIRMED : (balanceMessage(e) ?? errorMessage(e, UNCONFIRMED)));
          recheck();
        }
        release();
      },
      modal: {
        ondismiss: () => {
          release();
          setMessage("You haven't completed the payment. The balance is still due.");
        },
      },
    });
    checkout.on("payment.failed", () => {
      release();
      setMessage("Your payment could not be completed. The balance is still due.");
    });
    checkout.open();
  }

  return { fare: fare.data, checking: fare.isFetching, recheck, done, confirming, earlierUnconfirmed, busy, message, pay };
}
