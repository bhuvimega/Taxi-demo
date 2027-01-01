"use client";

import { useAppliedCoupon } from "../hooks/use-coupon";
import { rupeesExact } from "@/shared/utils/format-currency";

type Props = { quoteId: string; vehicleCategoryId: string; price: string };

/** After the GST label while a code is applied: the line is still the quote's GST, and the API gives no new figure we know of. */
export function CouponTaxNote({ quoteId, vehicleCategoryId }: Omit<Props, "price">) {
  return useAppliedCoupon(quoteId, vehicleCategoryId) ? " before coupon" : null;
}

/** The fare card's total: the quote's price, or what the API says once a code is applied. */
export function CouponTotal({ quoteId, vehicleCategoryId, price }: Props) {
  const applied = useAppliedCoupon(quoteId, vehicleCategoryId);
  const total = applied && applied.total !== null ? rupeesExact(applied.total) : null;

  return (
    <>
      {applied && applied.discount !== null && (
        <div className="mt-3 flex justify-between gap-4 text-sm">
          <span className="min-w-0 break-words text-muted-foreground">Coupon {applied.code}</span>
          <span className="shrink-0 font-medium">-{rupeesExact(applied.discount)}</span>
        </div>
      )}
      <div className="mt-3 flex items-baseline justify-between gap-4 rounded-xl bg-brand-light px-4 py-3">
        <span className="text-sm font-semibold">{applied && !total ? "Total before coupon" : "Total payable"}</span>
        <span className="text-2xl font-extrabold text-brand-text">{total ?? price}</span>
      </div>
      {total && <p className="mt-2 text-xs text-muted-foreground">GST is recalculated in the total.</p>}
    </>
  );
}
