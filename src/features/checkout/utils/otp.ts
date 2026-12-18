import { OTP_CONFIG } from "@/config/auth";
import { demoOtp } from "@/config/env";

export type OtpCheck = "ok" | "wrong" | "expired" | "locked";

/**
 * Pure rules for checking a code. When the SMS provider exists, the SERVER does this check
 * (never the browser): replace the `code === OTP_CONFIG.demoCode` line with a call to your verify API.
 */
export function checkOtp(code: string, sentAt: number, attempts: number, now: number): OtpCheck {
  if (attempts >= OTP_CONFIG.maxAttempts) return "locked";
  if (now - sentAt > OTP_CONFIG.ttlMs) return "expired";
  // Fail closed: with demo OTP off (always so in production) no code is ever accepted here.
  return demoOtp && code === OTP_CONFIG.demoCode ? "ok" : "wrong";
}

/** The message to show for a failed check. `attemptsLeft` is how many tries remain after this one. */
export function otpMessage(check: Exclude<OtpCheck, "ok">, attemptsLeft: number) {
  if (check === "expired") return "This code has expired. Request a new one.";
  if (check === "locked" || attemptsLeft <= 0) return "Too many wrong attempts. Request a new code.";
  return `That code isn’t right. ${attemptsLeft} ${attemptsLeft === 1 ? "try" : "tries"} left.`;
}
