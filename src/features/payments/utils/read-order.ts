import { allowRazorpayTestKey } from "@/config/env";
import { num, pick, str } from "@/shared/utils/pick";

/** What the Razorpay checkout needs, from POST /bookings/{reference}/payments. */
export type RazorpayOrder = { orderId: string | null; keyId: string | null; amount: number | null; currency: string };

/**
 * Why a key must not be given to Razorpay checkout, or null when it may be.
 * "invalid": not rzp_test_xxxx / rzp_live_xxxx. "test-key-in-production": a test key in a production build (config/env.ts).
 */
export type KeyProblem = "invalid" | "test-key-in-production";
export function razorpayKeyProblem(key: string): KeyProblem | null {
  if (!/^rzp_(test|live)_[A-Za-z0-9]{6,}$/.test(key)) return "invalid";
  if (key.startsWith("rzp_test_") && !allowRazorpayTestKey) return "test-key-in-production";
  return null;
}

export function readOrder(data: unknown): RazorpayOrder {
  const keyEnv = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? null;
  return {
    orderId: str(pick(data, ["razorpayOrderId", "orderId", "order.id", "gatewayOrderId", "providerOrderId"])),
    keyId: str(pick(data, ["razorpayKeyId", "keyId", "key", "publicKey", "razorpayKey"])) ?? keyEnv,
    amount: num(pick(data, ["amountInPaise", "amountPaise", "order.amount", "amount"])),
    currency: str(pick(data, ["currency", "order.currency"])) ?? "INR",
  };
}
