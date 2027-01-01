"use client";
import Link from "next/link";
import { CalendarCheck, CalendarClock, Car, ChevronRight, MapPin, Tags, TriangleAlert } from "lucide-react";
import { countBy, pretty } from "@/features/admin/utils/rows";
import { useAdminQuery, useAdminTodayPickups } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { DashboardFigures } from "@/features/admin/components/DashboardFigures";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { rupees } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { get, num, str } from "@/shared/utils/pick";

export default function Page() {
  const bookings = useAdminQuery("admin/bookings");
  const rules = useAdminQuery("admin/pricing-rules");
  const cities = useAdminQuery("admin/cities");
  const vehicles = useAdminQuery("admin/vehicle-categories");
  const pickups = useAdminTodayPickups();

  const byStatus = countBy(bookings.rows, "status");
  const ready = !rules.loading && !rules.error;

  const tiles = [
    { label: "Bookings", value: bookings, href: "/admin/bookings", icon: CalendarCheck },
    { label: "Pricing rules", value: rules, href: "/admin/pricing", icon: Tags },
    { label: "Cities", value: cities, href: "/admin/cities", icon: MapPin },
    { label: "Vehicles", value: vehicles, href: "/admin/vehicles", icon: Car },
    // Fifth tile: full width under the 2 x 2 block until all five fit in one row.
    { label: "Pickups today", value: pickups, href: "/admin/bookings", icon: CalendarClock, className: "col-span-2 xl:col-span-1", errorText: "-" },
  ];

  const statuses = Object.entries(byStatus).sort((a, b) => b[1] - a[1]);
  const total = statuses.reduce((sum, [, n]) => sum + n, 0);

  // The five newest by createdAt (pickupAt when a row has none), from the list already loaded above (no extra request).
  const newest = (r: Record<string, unknown>) => Date.parse(str(r.createdAt) ?? str(r.pickupAt) ?? "") || 0;
  const latest = [...bookings.rows].sort((a, b) => newest(b) - newest(a)).slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" description="A quick look at your operation." />

      {ready && rules.rows.length === 0 && (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <TriangleAlert className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden="true" />
            <div className="min-w-0 text-sm">
              <p className="font-semibold">No pricing rules yet</p>
              <p className="mt-0.5 text-muted-foreground">Customers will see no fares until you add one.</p>
            </div>
          </div>
          <ButtonLink href="/admin/pricing" size="none" className="h-12 rounded-xl px-5 sm:h-11">
            Add a pricing rule
          </ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-5">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.label}
              href={t.href}
              className={`panel focus-ring group flex min-w-0 flex-col gap-3 p-4 transition-colors hover:border-brand sm:p-5 ${t.className ?? ""}`}
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-light text-brand-text">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm text-muted-foreground">{t.label}</div>
                <div className="text-2xl font-bold tabular-nums sm:text-3xl">
                  {t.value.loading ? (
                    "..."
                  ) : t.value.error ? (
                    <span className="text-destructive" title={t.value.error}>{t.errorText ?? "!"}</span>
                  ) : (
                    t.value.rows.length
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <ButtonLink href="/admin/bookings" size="none" className="h-12 rounded-xl px-5">
          <CalendarCheck className="size-4" aria-hidden="true" />
          Bookings
        </ButtonLink>
        <ButtonLink href="/admin/pricing" size="none" className="h-12 rounded-xl px-5">
          <Tags className="size-4" aria-hidden="true" />
          Add pricing rule
        </ButtonLink>
        <ButtonLink href="/admin/preview" size="none" className="h-12 rounded-xl px-5">
          <Car className="size-4" aria-hidden="true" />
          Fare preview
        </ButtonLink>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="panel min-w-0 p-4 sm:p-6 xl:col-span-2" aria-labelledby="latest">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="latest" className="font-semibold">Latest bookings</h2>
            <Link href="/admin/bookings" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
              View all <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {bookings.loading ? (
            <AdminLoading rows={3} />
          ) : bookings.error ? (
            <AdminError message={bookings.error} onRetry={bookings.reload} />
          ) : latest.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              No bookings yet.
            </p>
          ) : (
            <ul className="divide-y">
              {latest.map((b, i) => {
                const reference = str(b.reference);
                const status = str(b.status);
                const body = (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">{reference ?? "-"}</span>
                      {status && <Chip tone={statusTone(status)}>{pretty(status)}</Chip>}
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {str(get(b, "pickup.address")) ?? "-"} &rarr; {str(get(b, "drop.address")) ?? "-"}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-muted-foreground">{formatWhen(str(b.pickupAt))}</span>
                      <span className="font-semibold tabular-nums">{rupees(num(get(b, "fare.total")))}</span>
                    </div>
                  </>
                );
                return (
                  <li key={reference ?? i}>
                    {reference ? (
                      <Link
                        href={`/admin/bookings/${encodeURIComponent(reference)}`}
                        className="focus-ring -mx-2 block min-h-14 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60"
                      >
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

        {statuses.length > 0 && (
          <section className="panel min-w-0 p-4 sm:p-6" aria-labelledby="by-status">
            <h2 id="by-status" className="mb-4 font-semibold">Bookings by status</h2>
            <ul className="space-y-4">
              {statuses.map(([s, n]) => (
                <li key={s}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <Chip tone={statusTone(s)}>{pretty(s)}</Chip>
                    <span className="font-semibold tabular-nums">
                      {n} <span className="font-normal text-muted-foreground">({Math.round((n / total) * 100)}%)</span>
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={`${pretty(s)}: ${n} of ${total}`}
                  >
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(n / total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <DashboardFigures />
    </div>
  );
}
