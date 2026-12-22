"use client";

import Link from "next/link";
import { Bell, CarFront, LifeBuoy, Plus, UserRound } from "lucide-react";
import { useCustomerOverview } from "../hooks/use-customer-dashboard";
import { siteConfig } from "@/config/site";
import { TripRow } from "@/features/bookings/components/TripList";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {profile.name ? `Welcome back, ${profile.name.split(" ")[0]}` : "Welcome back"}
        </h1>
        <ButtonLink href={siteConfig.routes.booking}><Icon icon={Plus} /> Book a cab</ButtonLink>
      </div>

      {isPending ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={retry} />
      ) : (
        <>
          {unpaid.length > 0 && (
            <div role="status" className="panel flex flex-wrap items-center justify-between gap-3 bg-highlight/15 p-4 text-sm">
              <span>
                <strong>{unpaid.length}</strong> {unpaid.length === 1 ? "booking is" : "bookings are"} waiting for payment.
              </span>
              <ButtonLink href={unpaid.length === 1 && unpaid[0].reference ? `/pay/${encodeURIComponent(unpaid[0].reference)}` : "/customer/live-trips"}>
                {unpaid.length === 1 && unpaid[0].reference ? "Complete payment" : "View bookings"}
              </ButtonLink>
            </div>
          )}

          <dl className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="panel p-4 text-center">
                <dd className="text-2xl font-extrabold">{s.value}</dd>
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>

          <section aria-labelledby="next-trip">
            <h2 id="next-trip" className="mb-3 text-lg font-bold">Next trip</h2>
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
          <Link key={href} href={href} className="panel flex flex-col items-center gap-2 p-4 text-sm font-semibold transition-colors hover:border-brand">
            <IconTile icon={ItemIcon} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
