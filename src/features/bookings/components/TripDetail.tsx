"use client";

import Link from "next/link";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { errorMessage } from "@/shared/api/api-error";
import { statusTone } from "@/features/admin/components/DataTable";
import { useFinalFare, useTripBooking } from "../hooks/use-bookings";
import { TripInvoice } from "./TripInvoice";
import { TripTracking } from "./TripTracking";
import { TRACKED } from "@/features/tracking/utils/live";
import { TripFinalFare } from "./TripFinalFare";
import { TripPayments } from "./TripPayments";
import { TripRating } from "./TripRating";
import { ChangeTrip } from "./ChangeTrip";
import { TripChanges } from "./TripChanges";
import { useCancelTrip } from "../hooks/use-cancel-trip";
import { canCancel, canPay, formatWhen, isCompleted, isLiveTrip, rupees, statusText } from "../utils/read-booking";
import { Button, ButtonLink } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { Chip } from "@/components/common/Chip";
import { BookingInfo } from "./BookingInfo";
import { CancellationRules } from "./CancellationRules";
import BackButton from "@/components/layout/BackButton";
import { rupeesExact } from "@/shared/utils/format-currency";
import { get, num, str } from "@/shared/utils/pick";

/** A completed trip's price: the final total with the booked price under it, or the booked price alone until it is known. */
function CompletedPrice({ reference, booked }: { reference: string; booked: number | null }) {
  const total = useFinalFare(reference).data?.total;
  if (!total) return <p className="mt-1 text-lg font-bold">{rupees(booked)}</p>;

  return (
    <div className="mt-1">
      <p className="text-xs text-muted-foreground">Final fare</p>
      <p className="text-lg font-bold">{total}</p>
      {booked !== null && <p className="text-sm text-muted-foreground">Quoted: {rupeesExact(booked)}</p>}
    </div>
  );
}

/** With the final fare in the header, the booking's own fare is the quote. */
function CompletedInfo({ reference, data }: { reference: string; data: unknown }) {
  return <BookingInfo data={data} quoted={Boolean(useFinalFare(reference).data?.total)} />;
}

export default function TripDetail({ reference }: { reference: string }) {
  const q = useTripBooking(reference);
  const cancel = useCancelTrip(reference);

  if (q.isPending) return <LoadingState height="h-64" />;
  // A failed background refresh of a live trip keeps the page (and the start code) on screen.
  if (!q.data || (q.isError && !isLiveTrip(q.data.raw))) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  const b = q.data;
  /** Shown only here, and only while the API sends it. */
  const startCode = str(get(b.raw, "trip.startOtp")) ?? num(get(b.raw, "trip.startOtp"));

  const tripStatus = str(get(b.raw, "trip.status")) ?? "";

  return (
    <div className="space-y-4">
      {/* Phones: a compact back header in place of the text link. */}
      <div className="flex items-center gap-3 md:hidden">
        <BackButton href="/customer/live-trips" />
        <p className="text-lg font-bold">Trip details</p>
      </div>
      <Link href="/customer/live-trips" className="link-muted text-sm max-md:hidden">&larr; My Trips</Link>
      <div className="panel p-5 max-md:shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-md:min-w-0 max-md:break-words">
            <p className="font-mono text-sm font-semibold">{b.reference ?? reference}</p>
            <h1 className="text-xl font-extrabold">{[b.from, b.to].filter(Boolean).join(" → ") || "Trip details"}</h1>
            <p className="text-sm text-muted-foreground">{formatWhen(b.pickupAt)}{b.vehicle ? ` · ${b.vehicle}` : ""}</p>
          </div>
          <div className="sm:text-right">
            <Chip tone={statusTone(b.status ?? "")}>{statusText(b.status)}</Chip>
            {isCompleted(b.status) ? <CompletedPrice reference={reference} booked={b.total} /> : <p className="mt-1 text-lg font-bold">{rupees(b.total)}</p>}
          </div>
        </div>

        {/* Vendor-led rule: driver details are shown only when the API provides them. */}
        <div className="mt-4 flex flex-wrap gap-3">
          {canPay(b.status) && <ButtonLink href={`/pay/${encodeURIComponent(reference)}`} className="h-11">Pay now</ButtonLink>}
          {canCancel(b.status) && !cancel.confirming && (
            <Button variant="light" className="h-11 bg-muted text-destructive hover:bg-border" onClick={cancel.ask}>Cancel booking</Button>
          )}
          <ChangeTrip reference={reference} booking={b} />
        </div>

        {cancel.confirming && (
          <div className="mt-4 rounded-xl bg-muted p-4">
            <p className="text-sm font-semibold">Cancel this booking?</p>
            {cancel.checking ? (
              <p className="text-sm text-muted-foreground">Checking the cancellation charge...</p>
            ) : cancel.quote && !cancel.quote.cancellable ? (
              <p className="text-sm text-muted-foreground">This booking can no longer be cancelled.</p>
            ) : cancel.quote?.paid === 0 && !cancel.quote.charge ? (
              <p className="text-sm text-muted-foreground">Nothing has been paid for this booking, so there is no charge and no refund.</p>
            ) : cancel.quote && cancel.quote.charge !== null && cancel.quote.refund !== null ? (
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Cancellation charge{cancel.quote.percent ? ` (${cancel.quote.percent}%)` : ""}</dt><dd className="font-semibold">{rupees(cancel.quote.charge)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Refund</dt><dd className="font-semibold">{rupees(cancel.quote.refund)}</dd></div>
              </dl>
            ) : (
              <div className="mt-1 text-sm">
                <p className="text-muted-foreground">We could not get the charge for this booking. The policy is:</p>
                <CancellationRules serviceType={b.serviceType} />
              </div>
            )}
            <label htmlFor="cx-reason" className="field-label mt-3">Reason (optional)</label>
            <div className="field-control">
              <input id="cx-reason" value={cancel.reason} maxLength={200} onChange={(e) => cancel.setReason(e.target.value)} />
            </div>
            <FormError>{cancel.error}</FormError>
            <div className="mt-3 flex gap-2 max-md:flex-wrap">
              <Button variant="light" className="bg-destructive text-background hover:bg-destructive/90 max-md:h-11 max-md:flex-1" disabled={cancel.busy || cancel.checking || cancel.quote?.cancellable === false} onClick={cancel.confirm}>{cancel.busy ? "Cancelling..." : "Yes, cancel"}</Button>
              <Button variant="light" className="bg-card text-foreground hover:bg-border max-md:h-11 max-md:flex-1" onClick={cancel.keep}>Keep booking</Button>
            </div>
          </div>
        )}
      </div>

      {startCode !== null && (
        <section className="panel p-5 text-center max-md:shadow-sm">
          <h2 className="font-semibold">Start code</h2>
          <p className="my-2 break-all font-mono text-4xl font-extrabold tracking-widest text-brand-text">{startCode}</p>
          <p className="text-sm text-muted-foreground">Give this code to your driver only when you are in the cab.</p>
        </section>
      )}

      {TRACKED.includes(tripStatus) && <TripTracking reference={reference} tripStatus={tripStatus} />}

      {isCompleted(b.status) && <TripFinalFare reference={reference} />}

      {isCompleted(b.status) && <TripRating reference={reference} />}

      {b.status !== null && !canPay(b.status) && <TripInvoice reference={reference} />}

      {isCompleted(b.status) ? <CompletedInfo reference={reference} data={b.raw} /> : <BookingInfo data={b.raw} />}

      <TripPayments reference={reference} />

      <TripChanges reference={reference} />
    </div>
  );
}
