import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { ButtonLink } from "@/components/common/Button";
import type { QuoteOption, QuoteTrip } from "@/features/quotes/utils/read-options";
import { rupees } from "@/features/quotes/utils/read-options";
import { FareLines, Inclusions } from "@/features/quotes/components/FareDetails";
import { formatWhen } from "@/shared/utils/format-date";
import { humanize } from "@/shared/utils/format-text";

type Line = { label: string; value: ReactNode; long?: boolean };

/** Where, when and which car, from the quote. A row is left out when the quote does not have it. */
export function TripSummary({ option: o, trip }: { option: QuoteOption; trip: QuoteTrip }) {
  const lines: Line[] = [
    ...(trip.serviceType ? [{ label: "Trip type", value: <span className="capitalize">{humanize(trip.serviceType)}</span> }] : []),
    ...(trip.pickup ? [{ label: "Pickup", value: trip.pickup, long: trip.pickup.length > 28 }] : []),
    ...(trip.drop ? [{ label: "Drop", value: trip.drop, long: trip.drop.length > 28 }] : []),
    ...(trip.pickupAt ? [{ label: "Pickup time", value: formatWhen(trip.pickupAt) }] : []),
    ...(trip.returnAt ? [{ label: "Return time", value: formatWhen(trip.returnAt) }] : []),
    ...(trip.distanceKm !== null ? [{ label: "Distance", value: `${trip.distanceKm} km` }] : []),
    ...(trip.passengers !== null ? [{ label: "Passengers", value: trip.passengers }] : []),
    {
      label: "Vehicle",
      value: (
        <>
          {o.name}
          {o.examples && <span className="block text-xs font-normal text-muted-foreground">{o.examples} or similar</span>}
        </>
      ),
    },
  ];

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Review your booking</h1>
        <ButtonLink href={siteConfig.routes.booking} size="none" className="h-11 rounded-lg px-5 text-sm">
          Modify booking
        </ButtonLink>
      </div>
      <dl className="mt-2">
        {lines.map(({ label, value, long }) => (
          <div key={label} className={`flex gap-x-6 gap-y-0.5 border-b py-3 text-sm last:border-b-0 ${long ? "flex-col" : "items-start justify-between"}`}>
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className={`min-w-0 break-words font-medium [overflow-wrap:anywhere] ${long ? "" : "text-right"}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The price: every fare line, subtotal, discount, GST and the total, with the fare and inclusions sections. Stays in view beside the form on laptops. */
export function FareSummary({ option: o, total, taxNote, wrapLines }: { option: QuoteOption; total?: ReactNode; taxNote?: ReactNode; wrapLines?: (lines: ReactNode) => ReactNode }) {
  const lines = <FareLines option={o} total={false} taxNote={taxNote} />;
  const price = o.total ?? o.fare;
  return (
    <aside className="panel p-5 sm:p-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto" aria-labelledby="fare-heading">
      <h2 id="fare-heading" className="font-bold">Fare summary</h2>
      <div className="mt-2">
        {wrapLines ? wrapLines(lines) : lines}
      </div>
      {total ?? (
        <div className="mt-3 flex items-baseline justify-between gap-4 rounded-xl bg-brand-light px-4 py-3">
          <span className="text-sm font-semibold">Total payable</span>
          <span className="text-2xl font-extrabold text-brand-text">{rupees(price)}</span>
        </div>
      )}
      <div className="mt-4">
        <Inclusions option={o} />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">The final fare is confirmed by the server. Fares are valid for 15 minutes.</p>
    </aside>
  );
}
