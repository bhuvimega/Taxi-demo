"use client";

import type { ReactNode } from "react";
import { Store } from "lucide-react";
import { AdminShell, type ShellNav } from "@/features/admin/components/AdminShell";
import { logout } from "@/shared/auth";

/** Only pages that exist are listed. */
const NAV: ShellNav[] = [{ href: "/vendor", label: "Vendor details", short: "Details", icon: Store }];
const TABS = ["/vendor"];

/** The vendor portal's frame: the admin panel's layout with the vendor's own menu. */
export function VendorShell({ children }: { children: ReactNode }) {
  return (
    <AdminShell name="Vendor" nav={NAV} tabs={TABS} onLogout={logout}>
      {children}
    </AdminShell>
  );
}
