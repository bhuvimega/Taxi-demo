"use client";

import Link from "next/link";
import { Bell, CarFront, LifeBuoy, Plus, UserRound } from "lucide-react";
import { useCustomerOverview } from "../hooks/use-customer-dashboard";
import { siteConfig } from "@/config/site";
import { TripRow, TripRowsSkeleton } from "@/features/bookings/components/TripList";
import { ButtonLink } from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { errorMessage } from "@/shared/api/api-error";
import { Icon, IconTile } from "@/components/icons";

const quick = [
  { href: "/customer/live-trips", label: "My Trips", icon: CarFront },
  { href: "/customer/notifications", label: "Notifications", icon: Bell },
  { href: "/customer/profile", label: "Profile", icon: UserRound },
  { href: "/customer/support", label: "Support", icon: LifeBuoy },
];

export default function Overview() {
  const { profile, isPending, error, retry, counts, next, unpaid } = useCustomerOverview();

  const stats = [
    { label: "Upcoming", value: counts.upcoming },
    { label: "Completed", value: counts.completed },
    { label: "Cancelled", value: counts.cancelled },
  ];

  return (
    <div className="space-y-6 max-md:space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight max-md:min-w-0 max-md:break-words max-md:text-xl">
          {profile.name ? `Welcome back, ${profile.name.split(" ")[0]}` : "Welcome back"}
        </h1>
        <ButtonLink href={siteConfig.routes.booking} className="max-md:h-11"><Icon icon={Plus} /> Book a cab</ButtonLink>
      </div>

      {isPending ? (
        <>
          <LoadingState className="max-md:hidden" />
          {/* Phones: the shape of the counts and the next trip */}
          <div className="space-y-4 md:hidden">
            <div className="grid grid-cols-3 gap-3" aria-hidden="true">
              {stats.map((s) => (
                <div key={s.label} className="panel h-[4.5rem] animate-pulse bg-border shadow-sm" />
              ))}
            </div>
            <div className="h-5 w-24 animate-pulse rounded bg-border" aria-hidden="true" />
            <TripRowsSkeleton rows={1} />
          </div>
        </>
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={retry} />
      ) : (
        <>
          {unpaid.length > 0 && (
            <div role="status" className="panel flex flex-wrap items-center justify-between gap-3 bg-highlight/15 p-4 text-sm max-md:shadow-sm">
              <span>
                <strong>{unpaid.length}</strong> {unpaid.length === 1 ? "booking is" : "bookings are"} waiting for payment.
              </span>
              <ButtonLink href={unpaid.length === 1 && unpaid[0].reference ? `/pay/${encodeURIComponent(unpaid[0].reference)}` : "/customer/live-trips"} className="max-md:h-11 max-md:w-full">
                {unpaid.length === 1 && unpaid[0].reference ? "Complete payment" : "View bookings"}
              </ButtonLink>
            </div>
          )}

          <dl className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="panel p-4 text-center max-md:p-3 max-md:shadow-sm">
                <dd className="text-2xl font-extrabold">{s.value}</dd>
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>

          <section aria-labelledby="next-trip">
            <h2 id="next-trip" className="mb-3 text-lg font-bold max-md:mb-2 max-md:text-base">Next trip</h2>
            {next ? (
              <ul><TripRow trip={next} /></ul>
            ) : (
              <EmptyState title="No upcoming trips" />
            )}
          </section>
        </>
      )}

      <nav aria-label="Quick links" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {quick.map(({ href, label, icon: ItemIcon }) => (
          <Link key={href} href={href} className="panel flex flex-col items-center gap-2 p-4 text-sm font-semibold transition-colors hover:border-brand max-md:shadow-sm max-md:active:scale-[0.97]">
            <IconTile icon={ItemIcon} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
