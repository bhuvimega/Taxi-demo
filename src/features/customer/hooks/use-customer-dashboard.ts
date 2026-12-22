"use client";

import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/shared/auth";
import { useRequireSession } from "@/features/auth/hooks/use-require-session";
import { useProfile } from "@/shared/auth/profile";
import { findBooking, normalizeReference, paymentStatusOf } from "@/features/trips/utils/bookings";
import { getFareBreakup } from "@/features/trips/utils/trips";
import { useNow, useMyBookings } from "@/features/trips/hooks/use-stored-bookings";
import { useBookings } from "@/features/bookings";
import { canPay } from "@/features/bookings/utils/read-booking";
import { buildNotifications } from "../utils/notifications";

/**
 * The /customer area guard: sends a logged-out visitor to /login (and back here afterwards).
 * `session` is undefined while checking, null when logged out.
 */
export function useCustomerArea() {
  const path = usePathname();
  const router = useRouter();
  const session = useRequireSession();

  const signOut = () => {
    logout();
    router.replace("/login");
  };
  const isActive = (href: string) => (href === "/customer" ? path === href : path.startsWith(href));

  return { session, signOut, isActive };
}

/** The dashboard overview: trip counts, the next upcoming trip and the trips still waiting for payment. */
export function useCustomerOverview() {
  const profile = useProfile();
  // The same three lists (and cache) as My Trips: the API decides which tab a booking belongs to.
  const upcoming = useBookings("upcoming");
  const completed = useBookings("completed");
  const cancelled = useBookings("cancelled");

  const queries = [upcoming, completed, cancelled];
  const trips = upcoming.data ?? [];
  const pickupMs = (at: string | null) => Date.parse(at ?? "") || Number.MAX_SAFE_INTEGER; // no date = last

  return {
    profile,
    isPending: queries.some((q) => q.isPending),
    error: queries.find((q) => q.isError)?.error,
    retry: () => queries.filter((q) => q.isError).forEach((q) => void q.refetch()),
    counts: { upcoming: trips.length, completed: completed.data?.length ?? 0, cancelled: cancelled.data?.length ?? 0 },
    next: [...trips].sort((x, y) => pickupMs(x.pickupAt) - pickupMs(y.pickupAt))[0],
    unpaid: trips.filter((t) => canPay(t.status)),
  };
}

/** One invoice: the booking, who it is billed to and the fare split. `paid` is false before payment. */
export function useInvoice(reference: string) {
  const bookings = useMyBookings();
  const profile = useProfile();
  const now = useNow();
  const booking = now > 0 ? findBooking(bookings, normalizeReference(reference), now) : undefined;

  return {
    ready: now > 0,
    booking,
    profile,
    paid: booking ? paymentStatusOf(booking) === "paid" : false,
    breakup: booking ? getFareBreakup(booking.total) : { fare: 0, gst: 0 },
  };
}

/** Alerts built from the customer's saved bookings, newest first. */
export function useNotifications() {
  return buildNotifications(useMyBookings());
}
