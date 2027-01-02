"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Ban,
  CalendarCheck,
  Calculator,
  Car,
  ChartColumn,
  CarFront,
  CreditCard,
  FileCheck,
  FileMinus,
  FileText,
  IdCard,
  LayoutDashboard,
  LifeBuoy,
  LocateFixed,
  LogOut,
  MapPin,
  MoreHorizontal,
  Navigation,
  ReceiptText,
  Route,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Store,
  Tags,
  TicketPercent,
  Undo2,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { signOutAdmin as logout } from "../hooks/use-admin-forms";

export type ShellNav = { href: string; label: string; short?: string; icon: LucideIcon; badge?: number };

/** Left out of the menu while there is no API for them; the pages stay. Remove a path here to show it again. */
const HIDDEN = ["/admin/customers"];

const NAV: ShellNav[] = [
  { href: "/admin", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/dispatch", label: "Dispatch", icon: Send },
  { href: "/admin/trips", label: "Trips", icon: Navigation },
  { href: "/admin/live-trips", label: "Live trips", short: "Live", icon: LocateFixed },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/vendors", label: "Vendors", icon: Store },
  { href: "/admin/drivers", label: "Drivers", icon: IdCard },
  { href: "/admin/fleet", label: "Fleet", icon: CarFront },
  { href: "/admin/documents", label: "Documents", icon: FileCheck },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
  { href: "/admin/credit-notes", label: "Credit notes", short: "Credits", icon: FileMinus },
  { href: "/admin/refunds", label: "Refunds", icon: Undo2 },
  { href: "/admin/settlements", label: "Settlements", icon: Wallet },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
  { href: "/admin/ratings", label: "Ratings", icon: Star },
  { href: "/admin/reports", label: "Reports", icon: ChartColumn },
  { href: "/admin/pricing", label: "Pricing rules", short: "Pricing", icon: Tags },
  { href: "/admin/preview", label: "Fare preview", icon: Calculator },
  { href: "/admin/cancellation-policies", label: "Cancellation", icon: Ban },
  { href: "/admin/cities", label: "Cities", icon: MapPin },
  { href: "/admin/vehicles", label: "Vehicles", icon: Car },
  { href: "/admin/service-types", label: "Trip types", icon: Route },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/roles", label: "Roles", icon: ShieldCheck },
  { href: "/admin/cms", label: "CMS", icon: FileText },
  { href: "/admin/users", label: "Users", icon: UserCog },
  { href: "/admin/audit-logs", label: "Audit logs", short: "Audit", icon: ScrollText },
  { href: "/admin/health", label: "System health", short: "Health", icon: Activity },
].filter((n) => !HIDDEN.includes(n.href));

// Phones show these as bottom tabs, the rest open from "More".
const TABS = ["/admin", "/admin/bookings", "/admin/payments", "/admin/pricing"];

/** A count on a menu item (e.g. new offers); nothing when there is none. */
const Badge = ({ count }: { count?: number }) =>
  count ? (
    <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-background">
      {count > 99 ? "99+" : count}
    </span>
  ) : null;

const Logo = () => (
  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-extrabold text-on-brand">
    G
  </span>
);

type ShellProps = {
  children: ReactNode;
  /** The defaults are the admin panel's; the vendor portal passes its own (see features/vendor/components/VendorShell). */
  name?: string;
  nav?: ShellNav[];
  tabs?: string[];
  onLogout?: () => void;
};

export function AdminShell({ children, name = "Admin", nav = NAV, tabs = TABS, onLogout = logout }: ShellProps) {
  const tabNav = nav.filter((n) => tabs.includes(n.href));
  const moreNav = nav.filter((n) => !tabs.includes(n.href));
  const home = nav[0].href;
  const pathname = usePathname();
  // The sheet is open only for the page it was opened on, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const more = openAt === pathname;
  const setMore = (open: boolean) => setOpenAt(open ? pathname : null);
  const [out, setOut] = useState(false); // "Log out?" confirmation

  useEffect(() => {
    if (!more && !out) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMore(false);
      setOut(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [more, out]);

  const isOn = (href: string) =>
    href === home ? pathname === home : pathname.startsWith(href);
  const current = nav.find((n) => isOn(n.href));
  const moreOn = moreNav.some((n) => isOn(n.href));

  // Covers the public site header/footer so the panel looks like its own app.
  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background md:flex-row">
      {/* Phone: app bar */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b bg-card px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:hidden">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <Logo />
          <span className="truncate">{current?.label ?? `GoCabxi ${name}`}</span>
        </span>
        <button className="icon-btn size-11" onClick={() => setOut(true)} aria-label="Log out">
          <LogOut className="size-5" aria-hidden="true" />
        </button>
      </header>

      {/* Tablet: icon rail. Laptop and up: full sidebar. */}
      <aside className="hidden shrink-0 flex-col border-r bg-card md:flex md:w-16 lg:w-64">
        <div className="flex items-center justify-center px-3 py-5 lg:justify-start lg:px-5">
          <span className="flex items-center gap-2 font-semibold">
            <Logo />
            <span className="hidden lg:inline">GoCabxi {name}</span>
          </span>
        </div>
        <nav
          className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 lg:px-3"
          aria-label={name}
        >
          {nav.map((n) => {
            const on = isOn(n.href);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                title={n.label}
                aria-current={on ? "page" : undefined}
                className={`focus-ring flex min-h-11 items-center justify-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm transition-colors lg:justify-start ${on ? "bg-brand-light font-semibold text-brand-text" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <span className="relative flex shrink-0">
                  <Icon className="size-5 shrink-0 lg:size-4" aria-hidden="true" />
                  <Badge count={n.badge} />
                </span>
                <span className="sr-only lg:not-sr-only">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-2 lg:p-3">
          <button
            className="link-muted flex min-h-11 w-full items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted lg:justify-start"
            onClick={() => setOut(true)}
            title="Log out"
          >
            <LogOut className="size-5 shrink-0 lg:size-4" aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Log out</span>
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-muted/30 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>

      {/* Phone: bottom tabs */}
      <nav
        className="relative z-20 flex shrink-0 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label={`${name} menu`}
      >
        {tabNav.map((n) => {
          const on = isOn(n.href);
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`focus-ring flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors ${on ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
            >
              <span className="relative flex">
                <Icon className="size-5" aria-hidden="true" />
                <Badge count={n.badge} />
              </span>
              <span className="max-w-full truncate">{n.short ?? n.label}</span>
            </Link>
          );
        })}
        {moreNav.length > 0 && (
          <button
            className={`focus-ring flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors ${moreOn || more ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
            onClick={() => setMore(!more)}
            aria-expanded={more}
          >
            <MoreHorizontal className="size-5" aria-hidden="true" />
            More
          </button>
        )}
      </nav>

      {more && (
        <div
          className="fixed inset-0 z-10 flex flex-col justify-end md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="More pages"
        >
          <button
            className="absolute inset-0 bg-overlay/50"
            onClick={() => setMore(false)}
            aria-label="Close menu"
          />
          <div className="relative max-h-[80dvh] overflow-y-auto rounded-t-3xl border-t bg-card p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] shadow-xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-input" aria-hidden="true" />
            <div className="grid grid-cols-3 gap-2">
              {moreNav.map((n) => {
                const on = isOn(n.href);
                const Icon = n.icon;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`focus-ring flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl px-2 py-3 text-center text-xs ${on ? "bg-brand-light font-semibold text-brand-text" : "bg-muted text-foreground"}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {n.label}
                  </Link>
                );
              })}
            </div>
            <button
              className="focus-ring mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-muted text-sm font-semibold"
              onClick={() => {
                setMore(false);
                setOut(true);
              }}
            >
              <LogOut className="size-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}

      {out && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-title"
        >
          <button
            className="absolute inset-0 bg-overlay/50"
            onClick={() => setOut(false)}
            aria-label="Close"
          />
          <div className="relative w-full rounded-t-3xl border-t bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-sm sm:rounded-2xl sm:border">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-input sm:hidden" aria-hidden="true" />
            <h2 id="logout-title" className="text-lg font-semibold">Log out?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You will need to sign in again to use the {name.toLowerCase()} panel.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                className="focus-ring flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto"
                onClick={onLogout}
              >
                <LogOut className="size-4" aria-hidden="true" />
                Log out
              </button>
              <button
                className="focus-ring h-12 w-full rounded-xl bg-muted px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70 sm:w-auto"
                onClick={() => setOut(false)}
              >
                Stay signed in
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
