import { Bus, Car, CarFront } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import { formatINR, rupees } from "@/shared/utils/format-currency";
import type { RouteCab, RoutePage } from "@/features/routes/utils/routes";
import { Icon, IconTile } from "@/components/icons";
import { buttonClass } from "@/components/common/Button";
import TripLink from "./TripLink";

const icons = { sedan: Car, suv: CarFront, bus: Bus } as const;

/** Green section: one card per cab type. */
export function FareCards({ page }: { page: RoutePage }) {
  const { facts: r } = page;
  const written = r.fareCards;
  const { live } = page;
  // The estimate note says only what the quote states.
  const extras = live?.extras.join(", ").replace(/, ([^,]*)$/, " and $1");

  return (
    <section className="section section-brand">
      <div className="site-container">
        <SectionHeading
          eyebrow="Our fares"
          title={written?.title ?? `${r.from} to ${r.to} taxi fare by car type`}
          description={written?.intro ?? page.fareIntro}
        />

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {page.cabs.map((cab: RouteCab) => {
            const ItemIcon = icons[cab.icon];
            return (
              <li key={cab.id} className="flex flex-col overflow-hidden rounded-2xl bg-card text-card-foreground">
                <div className="flex h-28 items-center justify-center bg-brand-light text-on-brand">
                  <Icon icon={ItemIcon} size={64} strokeWidth={1.4} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-extrabold">{written?.cabs[cab.id]?.name ?? cab.label}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{cab.models}</p>
                  <p className="mt-2 text-xs font-medium">{cab.seatsText}</p>
                  {written ? (
                    <>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">{written.cabs[cab.id]?.text}</p>
                      {live?.fares[cab.id] && <p className="mt-3 text-base font-extrabold">Estimated fare {rupees(live.fares[cab.id])}</p>}
                      <div className="mt-auto pt-4">
                        <TripLink trip="one-way" className={buttonClass({ variant: "highlight", className: "h-11 w-full" })}>
                          Check fare
                        </TripLink>
                      </div>
                    </>
                  ) : (
                    <div className="mt-4 border-t pt-4">
                      <p className="text-3xl font-extrabold tracking-tight">{formatINR(cab.oneWay)}</p>
                      <p className="text-xs text-muted-foreground">One-way, all-inclusive</p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 text-xs text-on-brand/80">
          {written?.note ?? "Fares are estimates for a standard one-way trip. The exact fare is confirmed when you book."}
        </p>
        {live?.lowest && (
          <p className="mt-2 text-xs text-on-brand/80">
            Estimate for a standard one-way trip{live.gst ? ", including GST" : ""}.{" "}
            {extras ? `${extras.charAt(0).toUpperCase()}${extras.slice(1)} charges are extra. ` : ""}
            The exact fare and inclusions are confirmed when you book.
          </p>
        )}
      </div>
    </section>
  );
}

/** White section: the same numbers as a comparison table. */
export function FareTable({ page }: { page: RoutePage }) {
  const { facts: r } = page;
  if (r.slimLayout) return null;

  return (
    <section className="section">
      <div className="site-container">
        <SectionHeading eyebrow="Compare cabs" title={`${r.from} to ${r.to} taxi fare table`} description={r.farePolicy?.tableIntro ?? page.tableIntro} />

        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">
              Taxi fares from {r.from} to {r.to} by cab type
            </caption>
            <thead className="bg-surface-dark text-surface-dark-foreground">
              <tr>
                {["Cab type", "Popular models", "Capacity", "One-way from", "Round-trip per km", "Airport pickup from"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-4 text-xs font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.cabs.map((cab, i) => (
                <tr key={cab.id} className={i % 2 === 1 ? "bg-muted" : "bg-card"}>
                  <th scope="row" className="px-5 py-4 font-bold">{cab.label}</th>
                  <td className="px-5 py-4 text-muted-foreground">{cab.models}</td>
                  <td className="px-5 py-4 text-muted-foreground">{cab.capacity}</td>
                  <td className="px-5 py-4 font-bold">{formatINR(cab.oneWay)}</td>
                  <td className="px-5 py-4 text-muted-foreground">{formatINR(cab.roundTripPerKm)}/km</td>
                  <td className="px-5 py-4 text-muted-foreground">{formatINR(cab.airportPickup)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/** What changes the fare (light grey on a slim layout, otherwise white under the table). Only for routes with written factors. */
export function FareFactors({ page }: { page: RoutePage }) {
  const { fareFactors, slimLayout } = page.facts;
  if (!fareFactors) return null;

  return (
    <section className={slimLayout ? "section bg-muted" : "section pt-0"}>
      <div className="site-container">
        <SectionHeading eyebrow={fareFactors.eyebrow} title={fareFactors.title} description={fareFactors.intro} />

        <ul className="grid gap-4 md:grid-cols-2">
          {fareFactors.items.map(({ title, text, icon: ItemIcon }) => (
            <li key={title} className={slimLayout ? "flex gap-4 rounded-2xl border bg-card p-5" : "flex gap-4 rounded-2xl border p-5"}>
              <IconTile icon={ItemIcon} size="sm" />
              <div className="min-w-0">
                <h3 className="text-base font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className={`mt-4 rounded-2xl ${slimLayout ? "bg-card" : "bg-muted"} px-5 py-4 text-sm leading-6 text-body`}>{fareFactors.note}</p>
      </div>
    </section>
  );
}
