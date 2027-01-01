"use client";

import type { ReactNode } from "react";
import { CarFront, ChartColumn, IdCard, Inbox, IndianRupee, LayoutDashboard, Navigation, ReceiptText, Star, Store } from "lucide-react";
import { AdminShell, type ShellNav } from "@/features/admin/components/AdminShell";
import { logout } from "@/shared/auth";
import { useNewOffersCount } from "../hooks/use-vendor-offers";

/** Only pages that exist are listed. */
const NAV: ShellNav[] = [
  { href: "/vendor", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/vendor/offers", label: "Offers", icon: Inbox },
  { href: "/vendor/live-trips", label: "Live trips", short: "Live", icon: Navigation },
  { href: "/vendor/vehicles", label: "Vehicles", icon: CarFront },
  { href: "/vendor/drivers", label: "Drivers", icon: IdCard },
  { href: "/vendor/earnings", label: "Earnings", icon: IndianRupee },
  { href: "/vendor/settlements", label: "Settlements", icon: ReceiptText },
  { href: "/vendor/ratings", label: "Ratings", icon: Star },
  { href: "/vendor/reports", label: "Reports", icon: ChartColumn },
  { href: "/vendor/details", label: "Vendor details", short: "Details", icon: Store },
];
const TABS = ["/vendor", "/vendor/offers", "/vendor/vehicles", "/vendor/drivers"];

/** The vendor portal's frame: the admin panel's layout with the vendor's own menu. */
export function VendorShell({ children }: { children: ReactNode }) {
  const newOffers = useNewOffersCount();
  const nav = NAV.map((n) => (n.href === "/vendor/offers" ? { ...n, badge: newOffers } : n));

  return (
    <AdminShell name="Vendor" nav={nav} tabs={TABS} onLogout={logout}>
      {children}
    </AdminShell>
  );
}
