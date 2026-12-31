// config/env.ts: settings read from .env.local. NEXT_PUBLIC_* values (safe for the browser) live here, plus the
// server-only contactEmail below (empty in the browser). The server-only GOCABXI_API_URL is read in
// shared/api/server/server-client.ts (used by the /api routes not yet moved).
//
// Payment mode is a SETTING, not hard-coded (spec Part 3):
//   NEXT_PUBLIC_PAYMENT_MODE=FULL | ADVANCE   NEXT_PUBLIC_ADVANCE_PERCENT=25   NEXT_PUBLIC_DEMO_PAYMENTS=true|false
export type PaymentMode = "FULL" | "ADVANCE";

/** Demo shortcuts (payments, OTP) must fail closed here: they can never be switched on by an env value. */
const isProduction = process.env.NODE_ENV === "production";

const pct = Number(process.env.NEXT_PUBLIC_ADVANCE_PERCENT);

export const paymentConfig = {
  /** Spec: full online payment is the recommended launch mode. */
  mode: (process.env.NEXT_PUBLIC_PAYMENT_MODE === "ADVANCE" ? "ADVANCE" : "FULL") as PaymentMode,
  /** Spec: the advance percentage is configuration-driven. */
  advancePercent: Number.isFinite(pct) && pct > 0 && pct < 100 ? pct : 25,
  /**
   * true  = show the DEMO payment gateway (no money moves; has a "Simulate failure" button).
   * Off by default: needs NEXT_PUBLIC_DEMO_PAYMENTS=true AND a non-production build. Never on in production.
   */
  demoPayments: !isProduction && process.env.NEXT_PUBLIC_DEMO_PAYMENTS === "true",
};

/**
 * Razorpay TEST keys (rzp_test_...) are refused in a production build, so a live site can never open a test checkout.
 * Staging exception: a staging site that runs as a production build (next start) and uses test keys on purpose
 * must set NEXT_PUBLIC_ALLOW_RAZORPAY_TEST_KEY=true. Never set it on the live site.
 */
export const allowRazorpayTestKey = !isProduction || process.env.NEXT_PUBLIC_ALLOW_RAZORPAY_TEST_KEY === "true";

/**
 * true = the checkout accepts the fixed demo OTP (no SMS is sent, any number "verifies").
 * Off by default: needs NEXT_PUBLIC_DEMO_OTP=true AND a non-production build. Never on in production.
 */
export const demoOtp = !isProduction && process.env.NEXT_PUBLIC_DEMO_OTP === "true";

/**
 * SERVER ONLY: how /api/contact emails a message (Resend). Never rename these to NEXT_PUBLIC_*.
 * Any one left empty = the message is not sent and the form shows an error.
 */
export const contactEmail = {
  apiKey: process.env.RESEND_API_KEY ?? "",
  to: process.env.CONTACT_TO_EMAIL ?? "",
  from: process.env.CONTACT_FROM_EMAIL ?? "",
};

/** What the booking page pre-selects. */
export const defaultPaymentOption: "part" | "full" = paymentConfig.mode === "ADVANCE" ? "part" : "full";

/** true = the booking form only offers cities the API returns (no built-in fallback list). */
export const REQUIRE_API_CITIES = process.env.NEXT_PUBLIC_REQUIRE_API_CITIES === "true";

/**
 * The GoCabxi API that the BROWSER calls directly (auth today; the other features will follow).
 * Set NEXT_PUBLIC_GOCABXI_API_URL to point at another environment, e.g. a staging API.
 */
export const GOCABXI_API_BASE_URL = `${(process.env.NEXT_PUBLIC_GOCABXI_API_URL || "https://api.gocabxi.com").replace(/\/+$/, "")}/api/v1`;
