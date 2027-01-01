"use client";

import { useEffect, useRef } from "react";
import { CancellationRules } from "./CancellationRules";
import { CouponBox } from "./CouponBox";
import { usePassengerForm } from "../hooks/use-passenger-form";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { Checkbox, TextArea, TextInput } from "@/components/form";
import { siteConfig } from "@/config/site";
import { rupeesExact } from "@/shared/utils/format-currency";

/** Creates the booking from a quote. The server decides the fare and the reference. `total` is only shown (phone bar). */
export default function PassengerForm({ quoteId, vehicleCategoryId, total, serviceType }: { quoteId: string; vehicleCategoryId: string; total: string; serviceType?: string | null }) {
  const { control, submit, busy, notice, next, coupon, couponBlocked } = usePassengerForm(quoteId, vehicleCategoryId);
  const noticeRef = useRef<HTMLDivElement>(null);

  // Phones: leaves room for the fixed bar. Removed when the page is left (also when Next keeps it hidden).
  useEffect(() => {
    document.body.classList.add("has-action-bar");
    return () => document.body.classList.remove("has-action-bar");
  }, []);

  // Phones: the button is always in reach, so a server message may be off screen. Bring it into view.
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) noticeRef.current?.scrollIntoView({ block: "center" });
  }, [notice]);

  return (
    <form onSubmit={submit} noValidate className="panel space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-bold">Passenger details</h2>
        <p className="text-sm text-muted-foreground">Leave these empty to use your own name and mobile number.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput control={control} name="passengerName" label="Passenger name" maxLength={80} />
        <TextInput control={control} name="passengerMobile" label="Passenger mobile" type="tel" placeholder="+919876543210" />
        <TextInput control={control} name="passengerEmail" label="Email" type="email" className="sm:col-span-2" />
        <TextArea
          control={control}
          name="specialNotes"
          label="Special instructions"
          rows={3}
          maxLength={300}
          showCount
          placeholder="e.g. Flight AI 540, lands 06:40"
          className="sm:col-span-2"
        />
      </div>
      <CouponBox coupon={coupon} />
      <div className="rounded-xl bg-muted p-4 text-sm">
        <h3 className="font-semibold">Cancellation policy</h3>
        <CancellationRules serviceType={serviceType} />
        <p className="mt-2">
          <Link href="/cancellation-policy" className="link-body font-semibold">Read the Cancellation Policy</Link>
        </p>
      </div>
      <Checkbox
        control={control}
        name="acceptTerms"
        label="I agree to the Terms & Conditions and Cancellation Policy"
        hint={
          <>
            <Link href="/terms" className="link-body font-semibold max-md:inline-flex max-md:min-h-11 max-md:items-center">Terms & Conditions</Link>
            {" | "}
            <Link href="/cancellation-policy" className="link-body font-semibold max-md:inline-flex max-md:min-h-11 max-md:items-center">Cancellation Policy</Link>
          </>
        }
      />
      {notice && (
        <div ref={noticeRef}>
          <FormError>{notice}</FormError>
          {couponBlocked && (
            <Button size="none" className="mt-3 h-11 w-full rounded-lg px-6 text-sm sm:w-auto" onClick={coupon.remove}>
              Remove code
            </Button>
          )}
          {next && (
            <ButtonLink
              href={next === "trips" ? siteConfig.routes.myTrips : siteConfig.routes.booking}
              variant="light"
              size="none"
              className="mt-3 h-11 w-full rounded-lg bg-muted px-6 text-sm text-foreground hover:bg-border sm:w-auto"
            >
              {next === "trips" ? "Check My Trips" : "Search again"}
            </ButtonLink>
          )}
        </div>
      )}
      {/* The one submit button. On phones its box is a fixed bar with the total. */}
      <div className="action-bar max-md:mb-0">
        <span className="shrink-0 md:hidden">
          <span className="block text-xs text-muted-foreground">{coupon.applied && coupon.applied.total === null ? "Before coupon" : "Total"}</span>
          <span className="block text-lg font-extrabold text-brand-text">{coupon.applied && coupon.applied.total !== null ? rupeesExact(coupon.applied.total) : total}</span>
        </span>
        <Button type="submit" size="cta" loading={busy} disabled={coupon.checking} loadingText="Booking..." className="max-md:min-w-0 max-md:flex-1 max-md:whitespace-normal max-md:px-3 max-md:leading-tight">
          Confirm booking and pay
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">A service provider and driver are assigned after your booking is confirmed.</p>
    </form>
  );
}
