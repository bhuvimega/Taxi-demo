"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import {
  formatWhen,
  rupees,
  statusText,
} from "@/features/bookings/utils/read-booking";
import { errorMessage } from "@/shared/api/api-error";
import { usePayBooking } from "../hooks/use-pay-booking";
import { Button, ButtonLink } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { Icon } from "@/components/icons";

/** Pay for a booking; the steps are in usePayBooking. */
export default function PaymentPanel({ reference }: { reference: string }) {
  const {
    booking: q,
    paid,
    inProgress,
    confirming,
    earlierUnconfirmed,
    unreadable,
    unconfirmed,
    busy,
    message,
    debug,
    pay,
  } = usePayBooking(reference);

  if (q.isPending) return <LoadingState height="h-64" />;
  if (q.isError)
    return (
      <ErrorState
        message={errorMessage(q.error)}
        onRetry={() => void q.refetch()}
      />
    );
  const b = q.data;

  if (paid)
    return (
      <section className="panel p-6 text-center sm:p-8" aria-live="polite">
        <Icon
          icon={CircleCheck}
          size="4xl"
          className="mx-auto text-brand-text"
        />
        <h1 className="mt-4 text-2xl font-extrabold">{statusText(b.status)}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Booking{" "}
          <strong className="font-mono text-foreground">
            {b.reference ?? reference}
          </strong>
        </p>
        <p className="mt-3 text-sm">
          We will show your driver and vehicle as soon as a service provider
          accepts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink
            href={`/customer/live-trips/${encodeURIComponent(reference)}`}
          >
            View booking
          </ButtonLink>
          <ButtonLink href="/customer/live-trips" variant="light" className="bg-muted text-foreground hover:bg-border">
            My Trips
          </ButtonLink>
        </div>
      </section>
    );

  // The API moved the booking past payment. It cannot be paid for again here, and we do not claim it was paid.
  if (inProgress)
    return (
      <section className="panel p-8 text-center" aria-live="polite">
        <h1 className="text-2xl font-extrabold">This booking is already being processed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Current status: {statusText(b.status)}. It cannot be paid for again from this page.
        </p>
        <ButtonLink
          href={`/customer/live-trips/${encodeURIComponent(reference)}`}
          className="mt-5"
        >
          View booking
        </ButtonLink>
      </section>
    );

  if (b.status === "cancelled")
    return (
      <section className="panel p-8 text-center">
        <h1 className="text-2xl font-extrabold">This booking was cancelled</h1>
        <ButtonLink href="/customer/live-trips" className="mt-5">
          My Trips
        </ButtonLink>
      </section>
    );

  // Paid in Razorpay, waiting for the API. No "Pay now" here, so a second order cannot be started.
  if (confirming)
    return (
      <section className="panel p-8 text-center" aria-live="polite" aria-busy="true">
        <h1 className="text-2xl font-extrabold">Confirming your payment…</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We are waiting for confirmation of your payment. Please do not pay again. This page checks by itself and
          can take a few minutes.
        </p>
        {message && <Message>{message}</Message>}
        {/* Only a status check here: never "Pay now" while a payment is being confirmed. */}
        <ActionBar total={rupees(b.total)}>
          <Button
            onClick={() => void q.refetch()}
            disabled={q.isFetching}
            size="cta"
            className="max-md:min-w-0 max-md:flex-1 max-md:px-3 md:mt-5"
          >
            {q.isFetching ? "Checking..." : "Check payment status"}
          </Button>
        </ActionBar>
        <p className="mt-4 flex flex-wrap justify-center gap-x-6 text-sm">
          <Link href={`/customer/live-trips/${encodeURIComponent(reference)}`} className="link-body inline-flex min-h-11 items-center max-md:hidden">
            Back to booking
          </Link>
          <Link href="/customer/live-trips" className="link-body inline-flex min-h-11 items-center">
            My Trips
          </Link>
        </p>
      </section>
    );

  if (unreadable)
    return (
      <ErrorState
        message="We could not read the payment status of this booking. Please do not pay again until it is confirmed."
        onRetry={() => void q.refetch()}
      />
    );

  return (
    <section className="panel p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Complete your payment</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your booking is confirmed only after payment.
      </p>
      <dl className="mt-5 space-y-2 rounded-xl bg-muted p-4 text-sm">
        <Row label="Booking" value={b.reference ?? reference} mono />
        <Row
          label="Trip"
          value={[b.from, b.to].filter(Boolean).join(" → ") || "-"}
        />
        <Row label="Pickup" value={formatWhen(b.pickupAt)} />
        <Row label="Car" value={b.vehicle ?? "-"} />
        <Row label="Total" value={rupees(b.total)} />
      </dl>
      {earlierUnconfirmed && (
        <Message>
          We could not confirm an earlier payment for this booking. If money was deducted, please contact support before
          paying again.
        </Message>
      )}
      {message && <Message>{message}</Message>}
      {debug !== null && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(debug, null, 2)}
        </pre>
      )}
      {/* With the "contact support" warning, Pay now is not pinned: it stays below the warning. */}
      <ActionBar total={rupees(b.total)} pinned={!earlierUnconfirmed || unconfirmed}>
        {unconfirmed ? (
          <Button
            onClick={() => void q.refetch()}
            disabled={q.isFetching}
            size="cta"
            className="max-md:min-w-0 max-md:flex-1 max-md:px-3 md:mt-5"
          >
            {q.isFetching ? "Checking..." : "Check payment status"}
          </Button>
        ) : (
          <Button onClick={pay} disabled={busy} size="cta" className="max-md:min-w-0 max-md:flex-1 max-md:px-3 md:mt-5">
            {busy ? "Opening payment..." : "Pay now"}
          </Button>
        )}
      </ActionBar>
      <p className="mt-4 flex flex-wrap justify-center gap-x-6 text-sm">
        <Link href={`/customer/live-trips/${encodeURIComponent(reference)}`} className="link-body inline-flex min-h-11 items-center max-md:hidden">
          Back to booking
        </Link>
        <Link href="/customer/live-trips" className="link-body inline-flex min-h-11 items-center">
          Pay later from My Trips
        </Link>
      </p>
    </section>
  );
}

/** Phones: the screen's one action in a fixed bottom bar, with the total. From md up it is a plain box. */
function ActionBar({ total, pinned = true, children }: { total: string; pinned?: boolean; children: ReactNode }) {
  // Leaves room for the bar. Removed when the bar goes (also when Next keeps this page hidden).
  useEffect(() => {
    if (!pinned) return;
    document.body.classList.add("has-action-bar");
    return () => document.body.classList.remove("has-action-bar");
  }, [pinned]);

  return (
    <div className={pinned ? "action-bar" : "max-md:mt-5"}>
      {pinned && (
        <span className="shrink-0 text-left md:hidden">
          <span className="block text-xs text-muted-foreground">Total</span>
          <span className="block text-lg font-extrabold text-brand-text">{total}</span>
        </span>
      )}
      {children}
    </div>
  );
}

/** A payment message. On phones it is brought into view, so it is not left below the bar. */
function Message({ children }: { children: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) ref.current?.scrollIntoView({ block: "center" });
  }, [children]);

  return (
    <div ref={ref} className="mt-4">
      <FormError>{children}</FormError>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`text-right font-semibold ${mono ? "font-mono" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
