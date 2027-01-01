"use client";

import Link from "next/link";
import { CarFront, IdCard, Inbox, UserCheck } from "lucide-react";
import { ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { pretty } from "@/features/admin/utils/rows";
import { RangeForm } from "@/features/admin/components/RangeForm";
import { useDateRange } from "@/features/admin/hooks/use-date-range";
import { useVendorDashboard } from "../hooks/use-vendor-dashboard";
import { VendorFigures } from "./VendorFigures";
import { useVendorProfile } from "../hooks/use-vendor-profile";
import { timeLeft } from "../utils/offer";

/** The account's status and what to do about it. */
function StatusCard({ v }: { v: ReturnType<typeof useVendorProfile> }) {
  if (v.loading) return <AdminLoading rows={1} />;
  if (v.notVendor) return <AdminError message={`This mobile number is not a vendor account. ${v.error} Log out to use another number.`} />;
  if (v.error) return <AdminError message={v.error} onRetry={v.reload} />;

  return (
    <section className="panel min-w-0 p-4 sm:p-6" aria-labelledby="account">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="account" className="font-semibold">Account status</h2>
        {v.status && <Chip tone={statusTone(v.status)}>{pretty(v.status)}</Chip>}
      </div>
      {v.notice && <p className={`mt-3 text-sm font-semibold break-words ${v.stopped ? "text-destructive" : ""}`}>{v.notice}</p>}
      {v.status && v.status !== "active" && <p className="mt-1 text-sm text-muted-foreground">Bookings arrive only when your account is Active.</p>}
      <ButtonLink href="/vendor/details" size="none" className="mt-3 h-11 w-full rounded-xl px-5 sm:w-auto">
        Vendor details
      </ButtonLink>
    </section>
  );
}

export default function VendorDashboard() {
  const profile = useVendorProfile();
  const v = useVendorDashboard();
  const dates = useDateRange();

  const tiles = [
    { label: "New offers", count: v.newOffers, href: "/vendor/offers?tab=new", icon: Inbox },
    { label: "Accepted, needs driver", count: v.needsDriver, href: "/vendor/offers?tab=accepted", icon: UserCheck },
    { label: "Active vehicles", count: v.vehicles, href: "/vendor/vehicles", icon: CarFront },
    { label: "Active drivers", count: v.drivers, href: "/vendor/drivers", icon: IdCard },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" />

      <StatusCard v={profile} />

      {!profile.notVendor && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">
            {tiles.map((t) => {
              const Icon = t.icon;
              return (
                <Link key={t.label} href={t.href} className="panel focus-ring flex min-w-0 flex-col gap-3 p-4 transition-colors hover:border-brand sm:p-5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-brand-light text-brand-text">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm text-muted-foreground">{t.label}</div>
                    {t.count.loading ? (
                      <AdminLoading rows={1} />
                    ) : t.count.error ? (
                      <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">{t.count.error}</p>
                    ) : (
                      <div className="text-2xl font-bold tabular-nums sm:text-3xl">{t.count.value ?? "-"}</div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          <section className="panel min-w-0 p-4 sm:p-6" aria-labelledby="latest">
            <h2 id="latest" className="mb-3 font-semibold">Latest new offers</h2>
            {v.newOffers.loading ? (
              <AdminLoading rows={3} />
            ) : v.newOffers.error ? (
              <AdminError message={v.newOffers.error} onRetry={v.newOffers.reload} />
            ) : v.latest.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                No new offers.
              </p>
            ) : (
              <ul className="divide-y">
                {v.latest.map((offer, i) => {
                  const line = (label: string) => offer.lines.find((l) => l.label === label)?.value ?? "-";
                  const body = (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-words font-semibold">{offer.reference || "Offer"}</span>
                        {offer.deadline !== null && <span className="rounded-xl bg-brand-light px-3 py-1 text-sm font-semibold text-brand-text">Time left: {timeLeft(offer.deadline - v.now)}</span>}
                      </div>
                      <p className="mt-1 text-sm break-words [overflow-wrap:anywhere]">{line("Pickup")}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{line("Pickup time")}</p>
                    </>
                  );
                  return (
                    <li key={offer.id || i}>
                      {offer.id ? (
                        <Link href={`/vendor/offers/${encodeURIComponent(offer.id)}`} className="focus-ring -mx-2 block min-h-14 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60">
                          {body}
                        </Link>
                      ) : (
                        <div className="py-3">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="min-w-0 space-y-3" aria-labelledby="figures">
            <h2 id="figures" className="font-semibold">Figures for a date range</h2>
            <RangeForm {...dates} />
            <VendorFigures report="dashboard" range={dates.range} />
          </section>
        </>
      )}
    </div>
  );
}
