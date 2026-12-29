// proxy.ts: runs on the server before a private page is rendered. No "signed in" cookie -> login page.
//
// This only decides which page to show. The cookie is a plain marker that anyone could set by hand, so it
// protects no data: the API checks the real token on every call, and RequireAuth / useRequireSession still
// check the saved login in the browser (e.g. when it has expired).
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATHS, RESUME_PARAM, SIGNED_IN_COOKIES } from "@/config/auth";
import { paymentConfig } from "@/config/env";

// The demo checkout (fares from static data, payment saved in the browser). It exists for development only:
// unless demo mode is on (never in production, see config/env.ts) these paths go to the home page.
const inside = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  if (pathname === LOGIN_PATHS.admin) return NextResponse.next();

  const demoPage = inside(pathname, "/booking") || inside(pathname, "/search-demo");
  if (!paymentConfig.demoPayments && (demoPage || inside(pathname, "/payment"))) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  // Demo mode on: /booking and /search-demo stay public, as before. /payment still needs a login (below).
  if (demoPage) return NextResponse.next();
  // Without a quote, /book only says "Choose a car first": nothing private.
  if (pathname === "/book" && !searchParams.has("quote")) return NextResponse.next();

  const scope = pathname === "/admin" || pathname.startsWith("/admin/") ? "admin" : "customer";
  if (request.cookies.has(SIGNED_IN_COOKIES[scope])) return NextResponse.next();

  const login = new URL(LOGIN_PATHS[scope], request.url);
  login.searchParams.set("next", pathname + search);
  login.searchParams.set(RESUME_PARAM, "1"); // lets a browser that IS signed in restore the cookie and come back
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    {
      // Whole path segments only: /book and /booking are different segments. /booking and /search-demo are listed so the demo gate above can see them.
      source: "/(customer|payment|pay|book|admin|booking|search-demo|vendor)/:path*",
      // Skip prefetches, or a link prefetched before login could keep its redirect after login.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
