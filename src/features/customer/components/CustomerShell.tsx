"use client";

import Link from "next/link";
import { Bell, CarFront, LayoutDashboard, LifeBuoy, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { useCustomerArea } from "../hooks/use-customer-dashboard";
import LoadingState from "@/components/common/LoadingState";
import { Icon } from "@/components/icons";

const links: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/customer", label: "Overview", icon: LayoutDashboard },
  { href: "/customer/live-trips", label: "My Trips", icon: CarFront },
  { href: "/customer/notifications", label: "Alerts", icon: Bell },
  { href: "/customer/profile", label: "Profile", icon: UserRound },
  { href: "/customer/support", label: "Support", icon: LifeBuoy },
];

/** Desktop: left sidebar. Phones use the site-wide bar (components/layout/BottomNav.tsx). */
export default function CustomerShell({ children }: { children: React.ReactNode }) {
  const { session, signOut: onLogout, isActive } = useCustomerArea(); // session: undefined = checking, null = logged out

  if (!session)
    return (
      <div className="site-container py-10">
        <LoadingState height="h-48" />
      </div>
    );

  return (
    <div className="site-container grid gap-6 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:py-10">
      <aside className="hidden md:block print:hidden">
        <nav aria-label="Customer dashboard" className="panel sticky top-24 space-y-1 p-2">
          {links.map(({ href, label, icon: ItemIcon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-link flex items-center gap-3"
            >
              <Icon icon={ItemIcon} size="lg" />
              {label}
            </Link>
          ))}
          <button type="button" onClick={onLogout} className="nav-link flex w-full items-center gap-3 text-destructive">
            <Icon icon={LogOut} size="lg" />
            Logout
          </button>
        </nav>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
