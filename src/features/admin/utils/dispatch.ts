// features/admin/utils/dispatch.ts: the dispatch answer as people read it, and what may be done yet.
// The API docs do not describe the answer. Nothing here changes what is sent or what the API allows.
import { BOOKING_STATUSES } from "@/config/statuses";
import { formatWhen } from "@/shared/utils/format-date";
import { isObj } from "@/shared/utils/pick";

const ID_KEY = /^(id|_id|uuid)$|(Id|Ids|_id)$/;
/** A value that is only an id (uuid, cuid or a 24-digit key), whatever it is called (e.g. "offeredBy"). */
const ID_VALUE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|c[a-z0-9]{24}|[0-9a-f]{24})$/i;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
/** RecordView already writes these names as dates. */
const DATED = /At$|^at$|^effective(From|Until)$/;

/** For the screen only: no internal ids, and every time written like "Offered at" (India time). */
export function dispatchView(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((v) => dispatchView(v, key)).filter((v) => v !== undefined);
  if (isObj(value)) {
    const entries = Object.entries(value)
      .filter(([k]) => !ID_KEY.test(k))
      .map(([k, v]) => [k, dispatchView(v, k)] as const)
      .filter(([, v]) => v !== undefined);
    // A group that held nothing but ids goes too.
    return entries.length === 0 && Object.keys(value).length > 0 ? undefined : Object.fromEntries(entries);
  }
  if (typeof value !== "string") return value;
  if (ID_VALUE.test(value)) return undefined;
  return ISO_TIME.test(value) && !DATED.test(key) ? formatWhen(value) : value;
}

const rank = (status: string | null) => BOOKING_STATUSES.findIndex((s) => s === status);

const hasAccepted = (value: unknown): boolean =>
  Array.isArray(value)
    ? value.some(hasAccepted)
    : isObj(value) && (value.status === "accepted" || value.offerStatus === "accepted" || Object.values(value).some(hasAccepted));

/** Why offering or assigning is not ready yet, or "". An unknown status blocks nothing: the API decides. */
export function dispatchBlocks(status: string | null, dispatch: unknown) {
  const at = rank(status);
  if (at === -1) return { offer: "", assign: "" };
  if (status === "cancelled") {
    const why = "This booking is cancelled.";
    return { offer: why, assign: why };
  }
  return {
    offer: at < rank("confirmed") ? "You can offer to a vendor once the booking is confirmed." : "",
    assign: at < rank("vendor_accepted") && !hasAccepted(dispatch) ? "You can assign a driver once a vendor has accepted the offer." : "",
  };
}
