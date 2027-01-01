// Step after "Select Car" (live): confirm passenger details, create the booking, then pay.
//   /book?quote=<quote id>&vehicle=<vehicle id>
import { PATTERNS } from "@/config/validation";
import type { Metadata } from "next";
import { Suspense } from "react";
import BookForm from "@/features/bookings/components/PassengerForm";
import { FareSummary, TripSummary } from "@/features/bookings/components/BookingSummary";
import { CouponLines, CouponTaxNote, CouponTotal } from "@/features/bookings/components/CouponTotal";
import { fetchQuote } from "@/features/quotes/api/quotes.server";
import { readOptions, readQuoteId, readTrip, rupees } from "@/features/quotes/utils/read-options";
import BackButton from "@/components/layout/BackButton";
import { firstParam } from "@/shared/utils/search-params";
import RequireAuth from "@/features/auth/components/RequireAuth";
import { ButtonLink, buttonClass } from "@/components/common/Button";
import LoadingState from "@/components/common/LoadingState";

export const metadata: Metadata = { title: "Confirm booking | GoCabxi", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function BookPage({ searchParams }: Props) {
  return (
    <div className="bg-muted">
      <main className="mx-auto w-full max-w-[640px] space-y-5 px-4 py-8 lg:max-w-5xl">
        <Suspense fallback={<LoadingState height="h-64" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

function Problem({ title, text, retry }: { title: string; text: string; retry?: string }) {
  return (
    <div className="panel mx-auto w-full max-w-[640px] p-6">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        {/* A plain link: the whole page loads again, so the quote is asked for again. */}
        {retry && <a href={retry} className={buttonClass({ className: "h-11" })}>Try again</a>}
        <ButtonLink href="/#booking" variant={retry ? "light" : "solid"} className={retry ? "h-11 bg-muted text-foreground hover:bg-border" : "h-11"}>Search again</ButtonLink>
      </div>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const quote = (firstParam(sp.quote) ?? "");
  const vehicle = (firstParam(sp.vehicle) ?? "");
  if (!PATTERNS.uuid.test(quote) || !PATTERNS.uuid.test(vehicle)) return <Problem title="Choose a car first" text="This link is incomplete." />;

  const loaded = await fetchQuote(quote);
  if (!loaded.ok)
    return loaded.expired ? (
      <Problem title="This quote is no longer available" text="Quotes last 15 minutes. Please search again to get a fresh fare." />
    ) : (
      <Problem title="Something went wrong" text="We could not load your quote. Please try again." retry={`/book?quote=${quote}&vehicle=${vehicle}`} />
    );
  const data = loaded.data;

  const option = readOptions(data).find((o) => o.vehicleCategoryId === vehicle);
  if (!readQuoteId(data) || !option) return <Problem title="That car is not in this quote" text="Please go back and choose a car again." />;

  // Booking needs a signed-in customer.
  return (
    <RequireAuth next={`/book?quote=${quote}&vehicle=${vehicle}`} fallback={<LoadingState height="h-64" />}>
      <BackButton label="Back to cars" />
      {/* Phones: trip, fare, then the form. Laptops: trip and form on the left, the fare card beside them. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <TripSummary option={option} trip={readTrip(data)} />
        <FareSummary option={option} total={<CouponTotal quoteId={quote} vehicleCategoryId={vehicle} price={rupees(option.total ?? option.fare)} />} taxNote={<CouponTaxNote quoteId={quote} vehicleCategoryId={vehicle} />} wrapLines={(lines) => <CouponLines quoteId={quote} vehicleCategoryId={vehicle}>{lines}</CouponLines>} />
        <BookForm quoteId={quote} vehicleCategoryId={vehicle} total={rupees(option.total ?? option.fare)} serviceType={readTrip(data).serviceType} />
      </div>
    </RequireAuth>
  );
}
