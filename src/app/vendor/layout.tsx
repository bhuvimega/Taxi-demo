import type { Metadata } from "next";
import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/components/RequireAuth";
import { VendorShell } from "@/features/vendor/components/VendorShell";

export const metadata: Metadata = {
  title: "Vendor | GoCabxi",
  robots: { index: false }, // private area: keep out of Google
};

// Only checks that someone is signed in (mobile OTP). The API decides whether that person is a vendor.
export default function VendorLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth next="/vendor" fallback={<div className="fixed inset-0 z-50 bg-background" aria-busy="true" />}>
      <VendorShell>{children}</VendorShell>
    </RequireAuth>
  );
}
