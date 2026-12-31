import { Chip } from "@/components/common/Chip";
import { statusTone } from "@/features/admin/components/DataTable";
import { pretty } from "@/features/admin/utils/rows";
import { isOpen, timeLeft, type Offer } from "../utils/offer";

const SOON_MS = 5 * 60_000;

/** One offer's reference, status, time left and main fields. Used by the inbox cards and the details page. */
export default function OfferSummary({ offer, now }: { offer: Offer; now: number }) {
  // Past its deadline but still "offered" in the answer: it is expired.
  const status = offer.status === "offered" && !isOpen(offer, now) ? "expired" : offer.status;
  const left = status === "offered" && offer.deadline !== null ? offer.deadline - now : null;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 break-words text-base font-semibold">{offer.reference || "Offer"}</p>
        {status && <Chip tone={status === "expired" ? "muted" : statusTone(status)}>{pretty(status)}</Chip>}
      </div>
      {left !== null && (
        <p className={`mt-2 rounded-xl px-3 py-2 text-sm font-semibold ${left < SOON_MS ? "bg-destructive/10 text-destructive" : "bg-brand-light text-brand-text"}`}>
          Time left: {timeLeft(left)}
        </p>
      )}
      <dl className="mt-3 grid grid-cols-2 content-start gap-x-3 gap-y-3 text-sm">
        {offer.lines.map(({ label, value }) => (
          <div key={label} className={value.length > 24 ? "col-span-2 min-w-0" : "min-w-0"}>
            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="break-words font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
