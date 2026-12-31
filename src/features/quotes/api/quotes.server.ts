// SERVER service for quotes. Public calls (no login). Never import this from a "use client" file.
import { backend } from "@/shared/api/server/server-client";
import { defaultMessage, messageFromBody } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";
import { isObj } from "@/shared/utils/pick";
import type { QuoteBody } from "../utils/build-quote-request";

export type QuoteResult = { ok: true; data: unknown } | { ok: false; status: number; message: string };

/** POST /quotes: ask for fares. */
export async function requestQuote(body: QuoteBody): Promise<QuoteResult> {
  try {
    const res = await backend(GOCABXI_API.quotes.create, { method: "POST", body: JSON.stringify(body) }, { auth: false });
    const data: unknown = await res.json().catch(() => null);
    if (res.ok) return { ok: true, data };
    const apiMessage = res.status < 500 ? messageFromBody(data) : "";
    return { ok: false, status: res.status, message: apiMessage || defaultMessage(res.status) };
  } catch {
    return { ok: false, status: 0, message: defaultMessage(0) };
  }
}

/** `expired` = the API answered 404, or the quote says `isExpired`. Any other failure may pass, so it is worth trying again. */
export type QuoteLoad = { ok: true; data: unknown } | { ok: false; expired: boolean };

/** GET /quotes/{id}: read a quote again on the booking page. */
export async function fetchQuote(id: string): Promise<QuoteLoad> {
  try {
    const res = await backend(GOCABXI_API.quotes.one(id), {}, { auth: false });
    if (!res.ok) return { ok: false, expired: res.status === 404 };
    const data: unknown = await res.json().catch(() => null);
    if (isObj(data) && data.isExpired === true) return { ok: false, expired: true };
    return data ? { ok: true, data } : { ok: false, expired: false };
  } catch {
    return { ok: false, expired: false };
  }
}
