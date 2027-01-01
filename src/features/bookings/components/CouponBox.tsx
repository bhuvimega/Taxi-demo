"use client";

import { useForm } from "react-hook-form";
import { useCouponOffers } from "../hooks/use-bookings";
import type { useCoupon } from "../hooks/use-coupon";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { TextInput } from "@/components/form";
import { rupeesExact } from "@/shared/utils/format-currency";

/** Offers and "Have a code?" on the booking page. One code at a time. Sits inside the booking form, so its buttons never submit it. */
export function CouponBox({ coupon }: { coupon: ReturnType<typeof useCoupon> }) {
  const { applied, apply, remove, checking, message } = coupon;
  const offers = useCouponOffers().data ?? [];
  const { control, getValues, reset } = useForm({ defaultValues: { code: "" } });
  const applyTyped = () => {
    void apply(getValues("code")).then((ok) => ok && reset());
  };

  return (
    <section className="space-y-3 rounded-xl bg-muted p-4 text-sm" aria-labelledby="coupon-heading">
      <h3 id="coupon-heading" className="font-semibold">Have a code?</h3>

      {applied ? (
        <div role="status" className="flex flex-col gap-3 rounded-xl bg-brand-light p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 break-words [overflow-wrap:anywhere]">
            <p className="font-semibold text-brand-text">{applied.code} applied</p>
            {applied.discount !== null && <p>Discount: {rupeesExact(applied.discount)}</p>}
            <p>{applied.total !== null ? `Total: ${rupeesExact(applied.total)}` : "The new total will be confirmed when you book."}</p>
          </div>
          <Button size="none" className="h-11 w-full shrink-0 rounded-lg px-5 sm:w-auto" onClick={remove}>
            Remove
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-end gap-2">
            <TextInput
              control={control}
              name="code"
              label="Coupon code"
              hideLabel
              placeholder="Enter code"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={40}
              className="min-w-0 flex-1"
              onKeyDown={(e) => {
                // Enter applies the code; it must not confirm the booking.
                if (e.key !== "Enter") return;
                e.preventDefault();
                applyTyped();
              }}
            />
            <Button size="none" className="h-12 shrink-0 rounded-xl px-5" disabled={checking} onClick={applyTyped}>
              {checking ? "Checking..." : "Apply"}
            </Button>
          </div>
          <FormError>{message}</FormError>

          {offers.length > 0 && (
            <div>
              <h4 className="mb-2 font-semibold">Offers</h4>
              <ul className="space-y-2">
                {offers.map((o) => (
                  <li key={o.code} className="flex items-center justify-between gap-3 rounded-xl bg-card p-3">
                    <div className="min-w-0 break-words [overflow-wrap:anywhere]">
                      <p className="font-mono font-semibold">{o.code}</p>
                      {o.title && <p>{o.title}</p>}
                      {o.text && <p className="text-muted-foreground">{o.text}</p>}
                    </div>
                    <Button size="none" className="h-11 shrink-0 rounded-lg px-4" aria-label={`Apply ${o.code}`} disabled={checking} onClick={() => void apply(o.code)}>
                      Apply
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
