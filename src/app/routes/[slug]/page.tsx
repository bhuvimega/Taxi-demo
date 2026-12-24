import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { routeFacts } from "@/content/routes";
import { buildRoutePage, getRouteFacts, routeUrl } from "@/features/routes/utils/routes";
import { FareCards, FareFactors, FareTable } from "@/features/routes/components/FareSection";
import { BookInfo, RouteGuides, RouteStops, TripTypes } from "@/features/routes/components/RouteInfo";
import { Customise, OtherServices, Perks, WhyUs } from "@/features/routes/components/RouteExtras";
import { Destinations, RouteCta, RouteFaq } from "@/features/routes/components/RouteFaq";
import RouteHero from "@/features/routes/components/RouteHero";
import RouteStats from "@/features/routes/components/RouteStats";
import { getRouteFare } from "@/features/routes/api/route-fare.server";

type PageProps = { params: Promise<{ slug: string }> };

// Pre-builds one page per route in content/routes.ts.
export function generateStaticParams() {
  return routeFacts.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const facts = getRouteFacts((await params).slug);
  if (!facts) return {};
  const page = buildRoutePage(facts);
  return {
    title: facts.metaTitle ?? `${page.seoTitle} | GoCabxi`,
    description: facts.metaDescription ?? page.seoDescription,
    alternates: { canonical: routeUrl(facts.slug) },
  };
}

export default async function RoutePage({ params }: PageProps) {
  const facts = getRouteFacts((await params).slug);
  if (!facts) notFound();

  const live = facts.liveFare ? await getRouteFare(facts.fromCity, facts.toCity) : null;
  const page = buildRoutePage(facts, live);

  // Structured data for Google: breadcrumb trail + the FAQ.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          { "@type": "ListItem", position: 2, name: "Routes", item: "/routes" },
          { "@type": "ListItem", position: 3, name: `${facts.from} to ${facts.to}`, item: routeUrl(facts.slug) },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  return (
    <>
      <RouteHero page={page} />
      <RouteStats page={page} />
      <RouteGuides page={page} />
      <FareCards page={page} />
      <FareTable page={page} />
      <FareFactors page={page} />
      <TripTypes page={page} />
      <RouteStops page={page} />
      <BookInfo page={page} />
      <Customise page={page} />
      <WhyUs page={page} />
      <Perks page={page} />
      <OtherServices page={page} />
      <RouteFaq page={page} />
      <Destinations page={page} />
      <RouteCta page={page} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
