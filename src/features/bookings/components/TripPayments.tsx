"use client";

import { usePayments } from "../hooks/use-bookings";
import { pretty } from "@/features/admin/utils/rows";
import { rupeesExact } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";

const PURPOSE: Record<string, string> = { booking: "Booking payment", balance: "Balance payment" };

/** The booking's payments, read only. Nothing is shown unless the API sends some. */
export function TripPayments({ reference }: { reference: string }) {
  const { data } = usePayments(reference);
  if (!data || data.length === 0) return null;

  return (
    <section className="panel min-w-0 p-5 max-md:shadow-sm">
      <h2 className="font-bold">Payments</h2>
      <ul className="divide-y">
        {data.map((p, i) => (
          <li key={i} className="flex items-start justify-between gap-x-6 py-3 text-sm">
            <div className="min-w-0 break-words">
              <p className="font-medium">{(p.purpose && (PURPOSE[p.purpose] ?? pretty(p.purpose))) || "Payment"}</p>
              <p className="text-muted-foreground">
                {[p.at && formatWhen(p.at), p.status && pretty(p.status), p.method && pretty(p.method)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <p className="shrink-0 font-bold">{rupeesExact(p.amount)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
