import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { routeFacts } from "@/content/routes";
import { routeUrl } from "@/features/routes/utils/routes";
import { getRouteFare } from "@/features/routes/api/route-fare.server";
import { rupees } from "@/shared/utils/format-currency";
import { buttonClass } from "@/components/common/Button";
import { Icon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Popular Cab Routes | GoCabxi",
  description: "One-way cab fares, distances and travel times for popular intercity routes across India.",
};

export default async function RoutesIndexPage() {
  // The only price shown is a live one, from the same cached quote as the route page.
  const routes = await Promise.all(
    routeFacts.map(async (r) => ({ r, fare: r.liveFare ? (await getRouteFare(r.fromCity, r.toCity)).lowest : null })),
  );

  return (
    <div className="bg-muted">
      <section className="py-12 sm:py-16">
        <div className="site-container">
          <p className="eyebrow">Routes</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Popular cab routes</h1>
          <p className="mt-3 max-w-[620px] text-base text-muted-foreground">
            Pick a route to see the distance, travel time, fares by car type and places to stop on the way.
          </p>

          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {routes.map(({ r, fare }) => (
              <li key={r.slug}>
                <Link href={routeUrl(r.slug)} className="panel group flex h-full flex-col p-6 transition-shadow hover:shadow-md focus-ring">
                  <h2 className="text-lg font-extrabold group-hover:text-brand-text">
                    {r.from} to {r.to}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.distanceKm} km · {r.duration}
                  </p>
                  <div className="mt-auto pt-4">
                    {fare ? (
                      <>
                        <p className="text-sm">
                          Starting from <strong className="text-lg font-extrabold">{rupees(fare)}</strong> (estimate)
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-text">
                          View fares <Icon icon={ArrowRight} size="sm" />
                        </span>
                      </>
                    ) : (
                      <span className={buttonClass({ variant: "highlight", className: "h-11 w-full" })}>Check fare</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
