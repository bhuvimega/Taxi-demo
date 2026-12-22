"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CarFront, House, LifeBuoy, UserRound } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useSession } from "@/shared/auth";
import { Icon } from "@/components/icons";

/**
 * Phones only: the app-style bar on the home page and the account screens. Search, book, pay and login have none.
 * The empty box before it is as tall as the bar, so the bar covers nothing (not even the footer).
 */
export default function BottomNav() {
  const path = usePathname();
  const session = useSession(); // undefined = checking

  const inAccount = path === "/customer" || path.startsWith("/customer/");
  if (path !== "/" && !inAccount) return null;

  const isTrips = path.startsWith(siteConfig.routes.myTrips);
  const isSupport = path.startsWith("/customer/support");

  const links = [
    { href: "/", label: "Home", icon: House, active: path === "/" },
    { href: siteConfig.routes.myTrips, label: "My Trips", icon: CarFront, active: isTrips },
    session === null
      ? { href: "/login", label: "Login", icon: UserRound, active: false }
      : { href: "/customer", label: "Account", icon: UserRound, active: inAccount && !isTrips && !isSupport },
    { href: "/customer/support", label: "Support", icon: LifeBuoy, active: isSupport },
  ];

  return (
    <>
      <div className="h-[calc(3.5rem+env(safe-area-inset-bottom))] md:hidden print:hidden" aria-hidden="true" />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        {links.map(({ href, label, icon: ItemIcon, active }) => (
          <Link key={label} href={href} aria-current={active ? "page" : undefined} className="bottom-nav-link">
            <Icon icon={ItemIcon} size="xl" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
