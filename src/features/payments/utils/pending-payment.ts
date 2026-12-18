// features/payments/utils/pending-payment.ts: "the customer paid in Razorpay, the API has not confirmed yet".
//
// Once Razorpay's window reports a payment, money may already have left the customer's account. Until the API shows the
// booking past "pending_payment", the pay page must not offer "Pay now" again, or a second order could be paid.
// The mark is kept in localStorage per booking, so a reload or a second tab respects it. It holds only a timestamp.
//
// It NEVER means "paid": only the API's booking status says that. It also expires, so a payment that really failed
// can be retried: after PENDING_MS the page lets the customer pay again, with a warning to check for a deduction first.
// A failed or dismissed Razorpay window never sets this mark.
import { STORAGE_KEYS } from "@/config/storage";

export type PendingState = "none" | "pending" | "expired";

/** How long the page waits for the API before it allows a retry. */
export const PENDING_MS = 30 * 60 * 1000;
/** Entries older than this are deleted whenever a new one is written. */
const PURGE_MS = 24 * 60 * 60 * 1000;
const CHANGED = "gocabxi:payment-pending-changed";

/** Used when the browser blocks localStorage, so the mark still works inside this tab. */
const memory = new Map<string, number>();

const slot = (reference: string) => `${STORAGE_KEYS.paymentPending}${reference}`;

function readAt(reference: string): number | null {
  try {
    const raw = localStorage.getItem(slot(reference));
    if (raw !== null && Number.isFinite(Number(raw))) return Number(raw);
  } catch {
    /* storage blocked: use memory */
  }
  return memory.get(reference) ?? null;
}

export function pendingState(reference: string): PendingState {
  const at = readAt(reference);
  if (at === null) return "none";
  return Date.now() - at < PENDING_MS ? "pending" : "expired";
}

/** Tells every listener (this tab, and via the "storage" event the others) to read the state again. */
export const notifyPendingChanged = () => window.dispatchEvent(new Event(CHANGED));

export function subscribePending(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function purgeOld() {
  try {
    const now = Date.now();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const name = localStorage.key(i);
      if (!name?.startsWith(STORAGE_KEYS.paymentPending)) continue;
      const at = Number(localStorage.getItem(name));
      if (!Number.isFinite(at) || now - at > PURGE_MS) localStorage.removeItem(name);
    }
  } catch {
    /* nothing to purge */
  }
}

export function markPaymentPending(reference: string) {
  const at = Date.now();
  memory.set(reference, at);
  purgeOld();
  try {
    localStorage.setItem(slot(reference), String(at));
  } catch {
    /* storage blocked: memory only */
  }
  notifyPendingChanged();
}

export function clearPaymentPending(reference: string) {
  memory.delete(reference);
  try {
    localStorage.removeItem(slot(reference));
  } catch {
    /* nothing to remove */
  }
  notifyPendingChanged();
}
