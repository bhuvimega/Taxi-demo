"use client";

import { usePayBalance } from "@/features/payments/hooks/use-pay-balance";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { rupeesExact } from "@/shared/utils/format-currency";

const MAIN = "mt-4 h-12 w-full rounded-full px-6 md:w-auto";

/** The fare after the trip, and "Pay balance" while something is due. Nothing is shown until the API sends it. */
export function TripFinalFare({ reference }: { reference: string }) {
  const { fare, checking, recheck, done, confirming, earlierUnconfirmed, busy, message, pay } = usePayBalance(reference);
  if (!fare || (fare.total === null && fare.due === null && fare.lines.length === 0)) return null;
  const { lines, total, paid, due } = fare;

  const rows = [
    ...lines,
    ...(total === null ? [] : [{ label: "Total", value: total, strong: true }]),
    ...(paid === null ? [] : [{ label: "Already paid", value: rupeesExact(paid) }]),
    ...(due !== null && due > 0 ? [{ label: "Balance due", value: rupeesExact(due), strong: true }] : []),
  ];

  return (
    <section className="panel min-w-0 p-5 max-md:shadow-sm">
      <h2 className="font-bold">Final fare</h2>
      <dl>
        {rows.map(({ label, value, strong }, i) => (
          <div key={`${label}-${i}`} className="flex items-start justify-between gap-x-6 border-b py-3 text-sm last:border-b-0">
            <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
            <dd className={`shrink-0 text-right ${strong ? "text-base font-bold" : "font-medium"}`}>{value}</dd>
          </div>
        ))}
      </dl>

      {done && (
        <p role="status" className="mt-3 rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">Balance paid</p>
      )}
      {due !== null && due <= 0 && <p className="mt-3 text-sm font-semibold text-brand-text">Paid in full</p>}
      {earlierUnconfirmed && (
        <FormError className="mt-3">We could not confirm an earlier payment for this booking. If money was deducted, please contact support before paying again.</FormError>
      )}
      <FormError className="mt-3">{message}</FormError>

      {confirming ? (
        <>
          {/* Only a status check here: never "Pay balance" while a payment is being confirmed. */}
          <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">We are waiting for confirmation of your payment. Please do not pay again.</p>
          <Button size="none" className={MAIN} onClick={recheck} disabled={checking}>
            {checking ? "Checking..." : "Check payment status"}
          </Button>
        </>
      ) : (
        !done &&
        due !== null &&
        due > 0 && (
          <Button size="none" className={MAIN} onClick={pay} disabled={busy}>
            {busy ? "Opening payment..." : "Pay balance"}
          </Button>
        )
      )}
    </section>
  );
}
