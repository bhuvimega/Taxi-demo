"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { errorMessage } from "@/shared/api/api-error";
import { useTokenStore } from "@/shared/auth/token-store";
import { useCheckCoupon } from "./use-bookings";
import { codeMessage, errorCode } from "../utils/read-booking";
import { readCheck, type CouponFare } from "../utils/read-coupon";

type Applied = { quoteId: string; vehicleCategoryId: string; code: string; discount: number | null; total: number | null; fare: CouponFare | null };

/** The one accepted code. Kept outside the form, because the fare card shows its total too. */
const useCouponStore = create<{ applied: Applied | null }>()(() => ({ applied: null }));

// Another sign-in may not be allowed the same code.
useTokenStore.subscribe((state, prev) => {
  if (state.customer?.login !== prev.customer?.login) useCouponStore.setState({ applied: null });
});

const isFor = (a: Applied | null, quoteId: string, vehicleCategoryId: string) => a !== null && a.quoteId === quoteId && a.vehicleCategoryId === vehicleCategoryId;

/** The accepted code for this quote and car, or null. */
export const useAppliedCoupon = (quoteId: string, vehicleCategoryId: string) =>
  useCouponStore((s) => (isFor(s.applied, quoteId, vehicleCategoryId) ? s.applied : null));

/** Apply (POST /coupons/check) and remove the code for one quote and car. */
export function useCoupon(quoteId: string, vehicleCategoryId: string) {
  const check = useCheckCoupon();
  const applied = useAppliedCoupon(quoteId, vehicleCategoryId);
  const key = `${quoteId}|${vehicleCategoryId}`;
  const [refused, setRefused] = useState({ key: "", message: "" });

  // Another quote or car: the code is not carried over.
  useEffect(() => {
    if (!isFor(useCouponStore.getState().applied, quoteId, vehicleCategoryId)) useCouponStore.setState({ applied: null });
  }, [quoteId, vehicleCategoryId]);

  const remove = () => {
    useCouponStore.setState({ applied: null });
    setRefused({ key: "", message: "" });
  };

  /** Resolves true when the code was accepted. */
  const apply = async (text: string) => {
    const code = text.trim().toUpperCase();
    remove();
    if (!code) return false;
    try {
      const answer = readCheck(await check.mutateAsync({ quoteId, vehicleCategoryId, codes: [code] }), code);
      if (!answer.ok) {
        setRefused({ key, message: answer.message });
        return false;
      }
      useCouponStore.setState({ applied: { quoteId, vehicleCategoryId, code, discount: answer.discount, total: answer.total, fare: answer.fare } });
      return true;
    } catch (e) {
      // The quote's own errors keep their friendly words; for the code itself the API's message is shown.
      setRefused({ key, message: (["QUOTE_EXPIRED", "QUOTE_NOT_FOUND"].includes(errorCode(e) ?? "") ? codeMessage(e) : null) ?? errorMessage(e) });
      return false;
    }
  };

  return { applied, apply, remove, checking: check.isPending, message: refused.key === key ? refused.message : "" };
}
