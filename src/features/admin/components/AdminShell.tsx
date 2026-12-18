"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  CalendarCheck,
  Calculator,
  Car,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  MoreHorizontal,
  Route,
  Settings,
  ShieldCheck,
  Tags,
} from "lucide-react";
import { signOutAdmin as logout } from "../hooks/use-admin-forms";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/pricing", label: "Pricing rules", icon: Tags },
  { href: "/admin/preview", label: "Fare preview", icon: Calculator },
  { href: "/admin/cities", label: "Cities", icon: MapPin },
  { href: "/admin/vehicles", label: "Vehicles", icon: Car },
  { href: "/admin/service-types", label: "Trip types", icon: Route },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/roles", label: "Roles", icon: ShieldCheck },
];

// Phones show the first four as bottom tabs, the rest open from "More".
const TABS = 4;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);

  const isOn = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const current = NAV.find((n) => isOn(n.href));
  const moreOn = NAV.slice(TABS).some((n) => isOn(n.href));

  // Covers the public site header/footer so the panel looks like its own app.
  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background md:flex-row">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b bg-card px-4 py-3 md:hidden">
        <span className="flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-extrabold text-on-brand">
            G
          </span>
          {current?.label ?? "GoCabxi Admin"}
        </span>
        <button className="icon-btn" onClick={logout} aria-label="Log out">
          <LogOut className="size-5" aria-hidden="true" />
        </button>
      </header>

      <aside className="hidden shrink-0 border-r bg-card md:block md:w-60">
        <div className="flex items-center px-4 py-5">
          <span className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-extrabold text-on-brand">
              G
            </span>
            GoCabxi Admin
          </span>
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {NAV.map((n) => {
            const on = isOn(n.href);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${on ? "bg-brand-light font-semibold text-brand-text" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-3 border-t px-4 py-3">
          <button
            className="link-muted flex items-center gap-2 text-sm"
            onClick={logout}
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-muted/30 p-4 md:p-6">
        {children}
      </main>

      <nav
        className="flex shrink-0 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Admin menu"
      >
        {NAV.slice(0, TABS).map((n) => {
          const on = isOn(n.href);
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] ${on ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
            >
              <Icon className="size-5" aria-hidden="true" />
              {n.label}
            </Link>
          );
        })}
        <button
          className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] ${moreOn || more ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
          onClick={() => setMore((v) => !v)}
          aria-expanded={more}
        >
          <MoreHorizontal className="size-5" aria-hidden="true" />
          More
        </button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-10 flex flex-col justify-end md:hidden">
          <button
            className="absolute inset-0 bg-overlay/50"
            onClick={() => setMore(false)}
            aria-label="Close menu"
          />
          <div className="relative rounded-t-2xl border-t bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-3 gap-2">
              {NAV.slice(TABS).map((n) => {
                const on = isOn(n.href);
                const Icon = n.icon;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setMore(false)}
                    aria-current={on ? "page" : undefined}
                    className={`flex flex-col items-center gap-2 rounded-xl px-2 py-3 text-center text-xs ${on ? "bg-brand-light font-semibold text-brand-text" : "bg-muted text-foreground"}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {n.label}
                  </Link>
                );
              })}
            </div>
            <button
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold"
              onClick={logout}
            >
              <LogOut className="size-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
