"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MapPin, Menu, Phone, X } from "lucide-react";
import Logo from "@/components/common/Logo";
import { siteConfig } from "@/config/site";
import { logout, useSession } from "@/shared/auth";
import AccountLink from "./AccountLink";
import NavLinks from "./NavLinks";
import { ButtonLink } from "@/components/common/Button";
import { Icon } from "@/components/icons";

export default function MobileMenu() {
  const pathname = usePathname();
  const { phone, routes } = siteConfig;

  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const isOpen = openedOn === pathname;
  const close = () => setOpenedOn(null);

  const router = useRouter();
  const session = useSession(); // undefined = checking, null = logged out
  const inTrips = pathname.startsWith(routes.myTrips);
  const inAccount = !inTrips && (pathname === "/login" || pathname === "/customer" || pathname.startsWith("/customer/"));
  // The highlight is for phones; from md up the menu looks as it did.
  const linkClass = "nav-link nav-link-mobile font-semibold md:aria-[current=page]:bg-transparent md:aria-[current=page]:text-header-link";

  // The same sign-out as the Profile page.
  const signOut = () => {
    close();
    logout();
    router.replace("/login");
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenedOn(null);
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenedOn(pathname)}
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        className="icon-btn max-md:size-11"
      >
        <Icon icon={Menu} size={25} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-100 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={close}
            className="absolute inset-0 size-full cursor-default bg-overlay/30"
          />

          {/* Side panel */}
          <aside
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="absolute inset-y-0 left-0 flex w-[min(88%,425px)] flex-col bg-background shadow-2xl"
          >
            <div className="flex h-[65px] shrink-0 items-center justify-between border-b px-4">
              <Logo onClick={close} />

              <button
                type="button"
                onClick={close}
                aria-label="Close navigation menu"
                className="icon-btn max-md:size-11"
              >
                <Icon icon={X} size={23} />
              </button>
            </div>

            <nav
              aria-label="Booking categories"
              className="flex flex-1 flex-col overflow-y-auto px-4 py-3"
            >
              <NavLinks variant="mobile" onNavigate={close} />

              <Link
                href={routes.myTrips}
                onClick={close}
                aria-current={inTrips ? "page" : undefined}
                className={`${linkClass} mt-2`}
              >
                My Trips
              </Link>

              <AccountLink onClick={close} current={inAccount} className={linkClass} />

              {session && (
                <button type="button" onClick={signOut} className="nav-link nav-link-mobile w-full shrink-0 font-semibold text-destructive md:hidden">
                  Logout
                </button>
              )}
            </nav>

            <div className="shrink-0 px-4 pb-4 pt-2 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
              <ButtonLink
                href={routes.trackRide}
                onClick={close}
                className="h-11 w-full"
              >
                <Icon icon={MapPin} />
                Track Ride
              </ButtonLink>

              <a
                href={phone.href}
                className="link-muted mt-3 flex items-center justify-center gap-2 py-2 text-sm max-md:min-h-11"
              >
                <Icon icon={Phone} size={15} />
                {phone.label}
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
