"use client";

import type { ReactNode } from "react";
import { useAppliedCoupon } from "../hooks/use-coupon";
import { FareRow } from "@/features/quotes/components/FareDetails";
import { rupeesExact } from "@/shared/utils/format-currency";

type Props = { quoteId: string; vehicleCategoryId: string; price: string };

/** The fare card's lines: the API's fare with the code applied, or the quote's own lines (`children`). */
export function CouponLines({ quoteId, vehicleCategoryId, children }: Omit<Props, "price"> & { children: ReactNode }) {
  const applied = useAppliedCoupon(quoteId, vehicleCategoryId);
  if (!applied?.fare) return children;
  const { lines, subtotal, discount, tax, gstPercent } = applied.fare;

  return (
    <dl className="text-sm">
      {lines.map((l) => (
        <FareRow key={l.label} label={l.label} value={rupeesExact(l.amount)} />
      ))}
      <FareRow label="Subtotal" value={rupeesExact(subtotal)} />
      <FareRow label={`Coupon ${applied.code}`} value={`-${rupeesExact(discount)}`} />
      <FareRow label={gstPercent !== null ? `GST (${gstPercent}%)` : "GST"} value={rupeesExact(tax)} />
    </dl>
  );
}

/** After the GST label when a code is applied without the API's fare: the line is still the quote's GST. */
export function CouponTaxNote({ quoteId, vehicleCategoryId }: Omit<Props, "price">) {
  const applied = useAppliedCoupon(quoteId, vehicleCategoryId);
  return applied && !applied.fare ? " before coupon" : null;
}

/** The fare card's total: the quote's price, or what the API says once a code is applied. */
export function CouponTotal({ quoteId, vehicleCategoryId, price }: Props) {
  const applied = useAppliedCoupon(quoteId, vehicleCategoryId);
  const total = applied && applied.total !== null ? rupeesExact(applied.total) : null;

  return (
    <>
      {applied && !applied.fare && applied.discount !== null && (
        <div className="mt-3 flex justify-between gap-4 text-sm">
          <span className="min-w-0 break-words text-muted-foreground">Coupon {applied.code}</span>
          <span className="shrink-0 font-medium">-{rupeesExact(applied.discount)}</span>
        </div>
      )}
      <div className="mt-3 flex items-baseline justify-between gap-4 rounded-xl bg-brand-light px-4 py-3">
        <span className="text-sm font-semibold">{applied && !total ? "Total before coupon" : "Total payable"}</span>
        <span className="text-2xl font-extrabold text-brand-text">{total ?? price}</span>
      </div>
      {total && !applied?.fare && <p className="mt-2 text-xs text-muted-foreground">GST is recalculated in the total.</p>}
    </>
  );
}
