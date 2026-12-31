"use client";

import { Suspense } from "react";
import { useAuthStatus } from "@/shared/auth/token-store";
import DriverHome from "./DriverHome";
import DriverLogin from "./DriverLogin";

/**
 * The sign-in form until a driver is signed in, then the app. Covers the website's header and bottom bar.
 * The whole screen on phones, a phone-width column on wider screens.
 */
export default function DriverPortal() {
  const auth = useAuthStatus("driver");

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-muted" aria-busy={auth === "checking" || undefined}>
      <div className="flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-background md:border-x">
        {auth === "in" ? <Suspense><DriverHome /></Suspense> : auth === "out" ? <DriverLogin /> : null}
      </div>
    </div>
  );
}
