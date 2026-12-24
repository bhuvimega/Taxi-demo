import { Bus, Car, CarFront, Check, Info, MapPin, X } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import { included, notIncluded, tripTypes } from "@/content/route-defaults";
import type { RoutePage } from "@/features/routes/utils/routes";
import TripLink from "./TripLink";
import { buttonClass } from "@/components/common/Button";
import { Icon, IconTile } from "@/components/icons";

/** "One-way, round-trip or group travel" — three cards. */
export function TripTypes({ page }: { page: RoutePage }) {
  const written = page.facts.tripCards;
  const cards = written ? written.cards.map((card, i) => ({ ...tripTypes[i], ...card })) : tripTypes;

  return (
    <section className={page.facts.slimLayout ? "section" : "section pt-0"}>
      <div className="site-container">
        <SectionHeading
          eyebrow="Choose your trip"
          title={written?.title ?? "One-way, round-trip or group travel"}
          description={written?.intro ?? page.tripIntro}
        />

        <ul className={written ? "grid gap-5 md:grid-cols-2" : "grid gap-5 md:grid-cols-3"}>
          {cards.map(({ title, text, cta, trip, icon: ItemIcon }) => (
            <li key={title} className="panel flex flex-col p-6">
              <IconTile icon={ItemIcon} tone="brand" />
              <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-body">{text}</p>
              {written ? (
                <TripLink trip={trip} className={buttonClass({ variant: "highlight", className: "mt-4 h-11 w-full" })}>
                  {cta}
                </TripLink>
              ) : (
                <TripLink trip={trip} className="mt-4 inline-flex w-fit items-center gap-1 text-sm font-semibold text-brand-text hover:underline focus-ring">
                  {cta} <span aria-hidden="true">→</span>
                </TripLink>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** "Popular places on the way" — heading left, list right. */
export function RouteStops({ page }: { page: RoutePage }) {
  return (
    <section className="section bg-muted">
      <div className="site-container">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="eyebrow">On the way</p>
            <h2 className="section-title">{page.stopsTitle}</h2>
            <p className="section-lead">{page.stopsIntro}</p>
          </div>

          <ul className="panel divide-y px-6">
            {page.facts.stops.map((s) => (
              <li key={s.place} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-4 sm:grid-cols-[1.2fr_0.6fr_2fr]">
                <span className="font-bold">{s.place}</span>
                <span className="text-xs font-semibold text-brand-text sm:order-none">{s.distance}</span>
                <span className="col-span-2 text-sm text-muted-foreground sm:col-span-1">{s.note}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-10 text-sm leading-6 text-body">{page.sightsLine}</p>
      </div>
    </section>
  );
}

/** "Book a … cab with GoCabxi" text + the included / not included panels. */
export function BookInfo({ page }: { page: RoutePage }) {
  const { bookInfo, farePolicy } = page.facts;
  // Driver allowance counts as included only when the live quote says so.
  const allowance = page.live?.driverAllowanceIncluded ? "Driver allowance" : null;
  const inFare = [...(farePolicy?.included ?? included), ...(allowance ? [allowance] : [])];
  const toCheck = (farePolicy?.check ?? notIncluded).filter((i) => i !== allowance);

  return (
    <section className="section">
      <div className="site-container grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="section-title">{bookInfo?.title ?? page.bookTitle}</h2>
          <div className="mt-5 space-y-4 text-base leading-7 text-body">
            {(bookInfo?.paragraphs ?? page.bookParagraphs).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {bookInfo && (
            <TripLink trip="one-way" className={buttonClass({ variant: "highlight", className: "mt-8 h-11 w-full px-8 sm:w-auto" })}>
              Check fare
            </TripLink>
          )}
        </div>

        <div className="space-y-5">
          <section className="panel p-6" aria-labelledby="inc-h">
            <h3 id="inc-h" className="text-lg font-bold">{farePolicy?.includedTitle ?? "Included in your fare"}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {inFare.map((i) => (
                <li key={i} className="flex items-center gap-3">
                  <Icon icon={Check} className="shrink-0 text-brand-text" /> {i}
                </li>
              ))}
            </ul>
          </section>

          <section className="panel p-6" aria-labelledby="exc-h">
            <h3 id="exc-h" className="text-lg font-bold">{farePolicy?.checkTitle ?? "Not included"}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-body">
              {toCheck.map((i) => (
                <li key={i} className="flex items-center gap-3">
                  <Icon icon={farePolicy ? Info : X} className="shrink-0 text-muted-foreground" /> {i}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}

const vehicles = [
  { label: "Sedan", icon: Car },
  { label: "SUV", icon: CarFront },
  { label: "Premium SUV", icon: CarFront },
  { label: "Tempo Traveller", icon: Bus },
];

/** A simple drawing of the route: two markers joined by a dashed line. */
function RouteMap({ from, to }: { from: string; to: string }) {
  return (
    <div className="rounded-2xl border bg-muted p-6 sm:p-8">
      <svg viewBox="0 0 320 180" role="img" aria-label={`Route from ${from} to ${to}`} className="mx-auto w-full max-w-[420px]">
        <path d="M50 130 C 120 130, 100 60, 170 80 S 230 100, 270 62" fill="none" strokeWidth="3" strokeDasharray="8 8" strokeLinecap="round" className="stroke-brand" />
        <MapPin x={32} y={97} width={36} height={36} aria-hidden="true" className="fill-brand-light text-brand-text" />
        <MapPin x={252} y={29} width={36} height={36} aria-hidden="true" className="fill-brand-light text-brand-text" />
        <text x="50" y="158" textAnchor="middle" className="fill-foreground text-[15px] font-bold">{from}</text>
        <text x="270" y="20" textAnchor="middle" className="fill-foreground text-[15px] font-bold">{to}</text>
      </svg>
    </div>
  );
}

/** Text sections above the fare cards. Only for routes with written guides. */
export function RouteGuides({ page }: { page: RoutePage }) {
  const { facts: r } = page;

  return r.guides?.map(({ eyebrow, title, paragraphs, visual }) => (
    // The vehicle introduction sits on a light green band; the travel guide stays white beside its map.
    <section key={title} className={visual === "vehicles" ? "section border-b bg-brand-light" : "section"}>
      <div className={visual === "map" ? "site-container grid items-center gap-10 lg:grid-cols-2" : "site-container"}>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="section-title">{title}</h2>
          <span aria-hidden="true" className="mt-4 block h-1 w-12 rounded-full bg-brand" />
          <div className="mt-5 max-w-[700px] space-y-4 text-base leading-7 text-body">
            {paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          {visual === "vehicles" && (
            <ul className="mt-6 flex flex-wrap gap-3">
              {vehicles.map(({ label, icon }) => (
                <li key={label} className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold">
                  <Icon icon={icon} size={22} className="text-brand-text" /> {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {visual === "map" && <RouteMap from={r.from} to={r.to} />}
      </div>
    </section>
  ));
}
