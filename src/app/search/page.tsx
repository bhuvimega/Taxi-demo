// Select Car: REAL fares from the GoCabxi API.
//   Home form -> /search?type=...&from=...  -> POST /quotes -> one card per vehicle -> /book
// The old demo-fare version is kept at /search-demo.
import type { Metadata } from "next";
import { Suspense } from "react";
import BenefitsBar from "@/features/search/components/BenefitsBar";
import LiveCarCard from "@/features/quotes/components/LiveCarCard";
import CarResults from "@/features/quotes/components/CarResults";
import SearchHeader from "@/features/search/components/SearchHeader";
import { fetchCities } from "@/features/cities/api/cities.server";
import { requestQuote } from "@/features/quotes/api/quotes.server";
import { readOptions, readQuoteId } from "@/features/quotes/utils/read-options";
import { buildQuoteRequest } from "@/features/quotes/utils/build-quote-request";
import { parseSearch, type RawParams } from "@/features/search/utils/search";
import { isPast } from "@/features/search/schemas/search-form.schema";
import { ButtonLink, buttonClass } from "@/components/common/Button";
import { SEARCH_PATH } from "@/config/booking";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Select Car | GoCabxi", robots: { index: false } };

type PageProps = { searchParams: Promise<RawParams> };

const UNREACHABLE = "We could not reach our booking service. Please try again.";
/** The second button of a pair: filled, but quieter than the first. */
const QUIET = "h-11 bg-muted text-foreground hover:bg-border";

export default function SearchPage({ searchParams }: PageProps) {
  // searchParams is request-time data, so it must be read inside <Suspense>.
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

function Notice({ title, text, action, retry }: { title: string; text: string; action?: string; retry?: string }) {
  return (
    <div className="site-container py-16 text-center">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        {/* A plain link: the whole page loads again, so the fares are asked for again. */}
        {retry && <a href={retry} className={buttonClass({ className: "h-11" })}>Try again</a>}
        <ButtonLink href="/" variant={retry ? "light" : "solid"} className={retry ? QUIET : "h-11"}>{action ?? "Change trip details"}</ButtonLink>
      </div>
    </div>
  );
}

async function Results({ searchParams }: PageProps) {
  const raw = await searchParams;
  const query = parseSearch(raw); // only used for the header (title, dates)

  if (!query) {
    return <Notice title="We couldn’t read your trip details" text="Please fill in the booking form again to see available cabs." action="Back to booking" />;
  }

  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const sameSearch = `${SEARCH_PATH}?${new URLSearchParams(Object.entries(flat).flatMap(([k, v]) => (v === undefined ? [] : [[k, v]])))}`;

  /* 1. cities from the API (public call, no login needed) */
  const cities = await fetchCities();
  // fetchCities returns an empty list when the API is slow or unreachable. Say that, not "we do not serve this city".
  if (cities.length === 0) return <Notice title="Could not get fares" text={UNREACHABLE} retry={sameSearch} />;

  /* 2. the form URL -> request body for POST /quotes */
  const built = buildQuoteRequest(flat, cities);
  if (!built.ok) return <Notice title="We cannot price this trip" text={built.error} />;
  // An old link or bookmark. pickupAt carries the India offset, so the server's own time zone does not matter.
  if (isPast(built.body.pickupAt)) return <Notice title="Please check your trip details" text="The pickup time has already passed. Please choose a new date and time." />;

  /* 3. ask the API for fares (the service turns any failure into a safe message) */
  const result = await requestQuote(built.body);
  if (!result.ok) {
    // No answer (status 0), timeout (408) or a server error: the same search may work on another try.
    const down = result.status === 0 || result.status === 408 || result.status >= 500;
    return <Notice title={down ? "Could not get fares" : "Please check your trip details"} text={down ? UNREACHABLE : result.message} retry={down ? sameSearch : undefined} />;
  }

  const quote = result.data;
  const quoteId = readQuoteId(quote);
  const options = readOptions(quote);

  return (
    <>
      <SearchHeader query={query} />

      <div className="site-container space-y-5 py-6">
        <BenefitsBar />

        {options.length === 0 && (
          <div className="panel p-8 text-center">
            <h2 className="text-lg font-bold">No cabs available for this trip</h2>
            <p className="mt-1 text-sm text-muted-foreground">We do not have a fare for this route yet. Try a different trip or call us.</p>
            <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <ButtonLink href="/" className="h-11">Change trip details</ButtonLink>
              <a href={siteConfig.phone.href} className={buttonClass({ variant: "light", className: QUIET })}>Call us</a>
            </div>
          </div>
        )}

        {options.length > 0 && (
          <CarResults
            key={quoteId}
            cars={options.map((o, i) => ({
              key: o.vehicleCategoryId ?? String(i),
              category: o.name,
              price: o.total ?? o.fare,
              card: (
                <LiveCarCard
                  option={o}
                  href={quoteId && o.vehicleCategoryId ? `/book?quote=${encodeURIComponent(quoteId)}&vehicle=${encodeURIComponent(o.vehicleCategoryId)}` : null}
                />
              ),
            }))}
          />
        )}

        <p className="text-center text-xs text-muted-foreground">
          Fares are valid for 15 minutes. The final fare is confirmed when you book.
        </p>
      </div>
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="site-container space-y-4 py-6" aria-busy="true">
      <div className="h-16 animate-pulse rounded-xl bg-muted" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-muted max-md:hidden" />
      ))}
      {/* Phones: shaped like the car cards (photo, name, details, price, button) */}
      {[0, 1].map((i) => (
        <div key={i} className="panel animate-pulse space-y-3 p-4 shadow-sm md:hidden">
          <div className="aspect-[2/1] rounded-xl bg-border sm:aspect-auto sm:h-36" />
          <div className="h-6 w-1/2 rounded bg-border" />
          <div className="h-4 w-3/4 rounded bg-border" />
          <div className="h-4 w-2/3 rounded bg-border" />
          <div className="h-8 w-28 rounded bg-border" />
          <div className="h-12 rounded-lg bg-border" />
        </div>
      ))}
    </div>
  );
}
