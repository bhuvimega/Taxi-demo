// SERVER service: the live one-way fare for a route page, cached so a page view does not create a new quote.
// Never import this from a "use client" file.
import { cacheLife } from "next/cache";
import { fetchCities } from "@/features/cities/api/cities.server";
import { requestQuote } from "@/features/quotes/api/quotes.server";
import { buildQuoteRequest } from "@/features/quotes/utils/build-quote-request";
import { readOptions, readTrip, type QuoteOption } from "@/features/quotes/utils/read-options";

/** API vehicle name → the cab id used on route pages. */
const CAB_IDS: Record<string, string> = { Sedan: "sedan", SUV: "suv", "Premium SUV": "premium-suv", "Tempo Traveller": "tempo" };

/** Only what the quote states. Anything it does not say is null, false or left out. */
export type RouteFare = {
  distanceKm: number | null;
  fares: Partial<Record<string, number>>; // keyed by cab id
  lowest: number | null;
  gst: boolean;
  extras: string[]; // "toll", "parking", "permit" when the quote excludes them
  driverAllowanceIncluded: boolean;
};

export async function getRouteFare(from: string, to: string): Promise<RouteFare> {
  "use cache";

  // A week ahead at 10 AM India time, so the estimate is for an ordinary daytime trip.
  const day = new Date(Date.now() + 7 * 86_400_000 + 19_800_000).toISOString().slice(0, 10);
  const request = buildQuoteRequest({ type: "one-way", from, to, pickup: `${day}T10:00` }, await fetchCities());
  const result = request.ok ? await requestQuote(request.body) : null;
  const data = result?.ok ? result.data : null;

  const fares: RouteFare["fares"] = {};
  const priced: QuoteOption[] = [];
  for (const option of readOptions(data)) {
    const id = CAB_IDS[option.name];
    if (!id || !option.total || option.total <= 0) continue;
    fares[id] = option.total;
    priced.push(option);
  }

  // One hour when there are fares. Otherwise try again after a minute, so an outage does not stick.
  if (priced.length > 0) cacheLife({ stale: 300, revalidate: 3600, expire: 7200 });
  else cacheLife({ stale: 300, revalidate: 60, expire: 3600 });

  const every = (test: (o: QuoteOption) => boolean) => priced.length > 0 && priced.every(test);
  const km = Math.round(readTrip(data).distanceKm ?? 0);

  return {
    distanceKm: km > 0 ? km : null,
    fares,
    lowest: priced.length > 0 ? Math.min(...priced.map((o) => o.total!)) : null,
    gst: every((o) => (o.tax ?? 0) > 0),
    extras: (["toll", "parking", "permit"] as const).filter((key) => every((o) => o[key] === "excluded")),
    driverAllowanceIncluded: every((o) => o.driverAllowance?.mode === "included"),
  };
}
