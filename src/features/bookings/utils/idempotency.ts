// features/bookings/utils/idempotency.ts: the Idempotency-Key sent with POST /bookings.
//
// Why: if the answer to "create booking" is lost (network drop, timeout, 5xx, reload, a second tab), the customer
// retries. The SAME key lets the API return the SAME booking instead of making a second one.
//
// How it is kept (localStorage, so every tab sees it; sessionStorage is not shared between tabs):
//   - one entry per signed-in customer + quote + car. The customer id comes from the access token's "sub" claim
//     (or userId / id). If it cannot be read, nothing is saved to storage (memory only): never guess a user.
//   - the entry holds the key, a time, and a SHA-256 hash of the request. It never holds a name, mobile or email,
//     and the customer id is only stored as a hash.
//   - same request -> same key. A changed request (other details) -> a new key.
//   - expired or unreadable entries (including the plain-text ones an earlier version wrote) are deleted on every read.
//   - the Web Locks API (when the browser has it) makes two tabs wait for each other while the key is chosen.
//   - logging out, or any change of the customer's tokens, empties the in-memory copy.
//
// WHAT THIS CANNOT DO: browser code cannot prevent duplicates. Locks and storage only make RETRIES safe in the
// normal case. The BACKEND must enforce all of this, and the API owner has to confirm it:
//   1. the same Idempotency-Key + same body returns the SAME booking (no second one);
//   2. keys are scoped PER AUTHENTICATED USER (the same key from two accounts must never collide or leak a booking);
//   3. the same key with a different body is rejected, and the answer for that case is known (409? 422?);
//   4. keys are remembered at least as long as a quote lives (15 minutes) and are not forgotten earlier;
//   5. ideally only one open booking per quote, whatever key is sent.
import { STORAGE_KEYS } from "@/config/storage";
import { useTokenStore } from "@/shared/auth/token-store";

type Entry = { fingerprint: string; key: string; at: number };

/** A quote only lives 15 minutes, so a key older than this belongs to a finished attempt. */
const MAX_AGE_MS = 6 * 60 * 60 * 1000;
const HASH = /^[0-9a-f]{64}$/;

const memory = new Map<string, Entry>();
let watching = false;

/** Forget the in-memory keys when the customer's login changes (logout, or another account). */
function watchLogin() {
  if (watching) return;
  watching = true;
  useTokenStore.subscribe((state, prev) => {
    if (state.customer !== prev.customer) memory.clear();
  });
}

async function sha256(text: string): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null; // needs https or localhost
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The signed-in customer's id from the access token (a JWT). Null when it cannot be read. */
function currentCustomerId(): string | null {
  const part = useTokenStore.getState().customer?.access.split(".")[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="))) as Record<string, unknown>;
    const id = claims.sub ?? claims.userId ?? claims.id;
    return typeof id === "string" || typeof id === "number" ? String(id) : null;
  } catch {
    return null;
  }
}

/** Deletes expired, malformed and old-format entries. Old ones held the whole request, so they must not stay. */
function purge() {
  try {
    const now = Date.now();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const name = localStorage.key(i);
      if (!name?.startsWith(STORAGE_KEYS.idempotency)) continue;
      let valid = false;
      try {
        const e = JSON.parse(localStorage.getItem(name) ?? "") as Partial<Entry>;
        valid = typeof e.key === "string" && typeof e.at === "number" && now - e.at < MAX_AGE_MS && typeof e.fingerprint === "string" && HASH.test(e.fingerprint);
      } catch {
        /* not JSON: remove it */
      }
      if (!valid) localStorage.removeItem(name);
    }
  } catch {
    /* storage blocked */
  }
}

type Place = { name: string; persist: boolean };

async function placeFor(quoteId: string, vehicleCategoryId: string): Promise<Place & { userHash: string | null }> {
  const customer = currentCustomerId();
  const userHash = customer ? await sha256(`customer:${customer}`) : null;
  return userHash
    ? { name: `${STORAGE_KEYS.idempotency}${userHash.slice(0, 32)}:${quoteId}:${vehicleCategoryId}`, persist: true, userHash }
    : { name: `memory:${customer ?? "unknown"}:${quoteId}:${vehicleCategoryId}`, persist: false, userHash: null };
}

function readEntry(place: Place): Entry | undefined {
  if (place.persist) {
    try {
      const e = JSON.parse(localStorage.getItem(place.name) ?? "") as Partial<Entry>;
      if (typeof e.key === "string" && typeof e.at === "number" && typeof e.fingerprint === "string") return e as Entry;
      return undefined;
    } catch {
      /* missing or blocked: fall through to memory */
    }
  }
  return memory.get(place.name);
}

function writeEntry(place: Place, entry: Entry) {
  memory.set(place.name, entry);
  if (!place.persist) return;
  try {
    localStorage.setItem(place.name, JSON.stringify(entry));
  } catch {
    /* storage blocked: memory only */
  }
}

/** The key for this booking attempt: the saved one if the request is unchanged and recent, otherwise a new one. */
export async function idempotencyKeyFor(quoteId: string, vehicleCategoryId: string, input: unknown): Promise<string> {
  watchLogin();
  purge();
  const place = await placeFor(quoteId, vehicleCategoryId);
  const body = JSON.stringify({ quoteId, vehicleCategoryId, input });
  const hash = await sha256(body);
  // Without a hash the request text is only ever held in memory (never written to storage).
  const target: Place = place.persist && !hash ? { name: `memory:${place.name}`, persist: false } : place;
  const fingerprint = hash ?? body;

  const choose = () => {
    const saved = readEntry(target);
    if (saved && saved.fingerprint === fingerprint && Date.now() - saved.at < MAX_AGE_MS) return saved.key;
    const entry = { fingerprint, key: crypto.randomUUID(), at: Date.now() };
    writeEntry(target, entry);
    return entry.key;
  };

  // Two tabs choosing at the same moment wait for each other; the second one then reads the first one's key.
  return typeof navigator !== "undefined" && navigator.locks ? navigator.locks.request(`gocabxi-idem:${target.name}`, choose) : choose();
}

export async function forgetIdempotencyKey(quoteId: string, vehicleCategoryId: string) {
  const place = await placeFor(quoteId, vehicleCategoryId);
  for (const name of [place.name, `memory:${place.name}`]) {
    memory.delete(name);
    try {
      localStorage.removeItem(name);
    } catch {
      /* nothing to remove */
    }
  }
}

/**
 * True when the API clearly REFUSED the request, so no booking was made and a fresh key is safe.
 * Not for: no answer (0), timeouts (408), conflicts/duplicates (409), 425, 429 or any 5xx. Those may mean the
 * booking exists, so the key is kept and a retry returns the same one. After a success the key is kept as well:
 * a reload or second tab then gets the same booking back, and a genuinely new booking needs a new quote.
 */
export const isDefiniteRefusal = (status: number) => status >= 400 && status < 500 && ![408, 409, 425, 429].includes(status);
