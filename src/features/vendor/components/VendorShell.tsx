"use client";

import type { ReactNode } from "react";
import { CarFront, IdCard, Store } from "lucide-react";
import { AdminShell, type ShellNav } from "@/features/admin/components/AdminShell";
import { logout } from "@/shared/auth";

/** Only pages that exist are listed. */
const NAV: ShellNav[] = [
  { href: "/vendor", label: "Vendor details", short: "Details", icon: Store },
  { href: "/vendor/vehicles", label: "Vehicles", icon: CarFront },
  { href: "/vendor/drivers", label: "Drivers", icon: IdCard },
];
const TABS = ["/vendor", "/vendor/vehicles", "/vendor/drivers"];

/** The vendor portal's frame: the admin panel's layout with the vendor's own menu. */
export function VendorShell({ children }: { children: ReactNode }) {
  return (
    <AdminShell name="Vendor" nav={NAV} tabs={TABS} onLogout={logout}>
      {children}
    </AdminShell>
  );
}
