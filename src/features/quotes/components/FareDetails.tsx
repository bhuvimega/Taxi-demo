import { Check, ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import type { QuoteOption } from "@/features/quotes/utils/read-options";
import { rupees } from "@/features/quotes/utils/read-options";
import { humanize } from "@/shared/utils/format-text";
import { Icon } from "@/components/icons";

// The fare and inclusions sections shared by the Select Car cards (/search) and the booking page (/book).

const cap = (s: string) => {
  const t = humanize(s);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** The bar that opens a "View ..." section: a filled button look, a roomy tap target on phones. */
const summaryClass =
  "focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg bg-brand-light px-4 text-sm font-semibold text-brand-text transition-colors hover:bg-brand-light/70 [&::-webkit-details-marker]:hidden";

type Row = { label: string; value?: string };

/** "Included", "Excluded", "Charged (₹500/day)": the driver allowance as the quote states it. */
export const allowanceText = (da: NonNullable<QuoteOption["driverAllowance"]>) =>
  da.mode === "included" ? "Included" : da.perDay ? `${cap(da.mode)} (${rupees(da.perDay)}/day)` : cap(da.mode);

/** What the price includes, and what is excluded or extra. Only things the quote states get a row. */
export function inclusions(o: QuoteOption) {
  const included: Row[] = o.lines.map((l) => ({ label: l.label }));
  if (o.tax !== null) included.push({ label: o.gstPercent !== null ? `Taxes (GST ${o.gstPercent}%)` : "Taxes" });

  const extra: Row[] = [];
  if (o.extraKmRate !== null) extra.push({ label: "Extra km", value: `${rupees(o.extraKmRate)}/km` });

  const da = o.driverAllowance;
  if (da?.mode === "included") included.push({ label: "Driver allowance" });
  else if (da) extra.push({ label: "Driver allowance", value: da.perDay ? `${rupees(da.perDay)}/day` : da.mode === "excluded" ? undefined : cap(da.mode) });

  for (const [label, mode] of [["Toll", o.toll], ["Parking", o.parking], ["Permit", o.permit]] as const) {
    if (mode === "included") included.push({ label });
    else if (mode) extra.push({ label, value: mode === "excluded" ? undefined : cap(mode) });
  }
  if (o.nightChargeApplied) extra.push({ label: "Night charge", value: "Applies" });
  if (o.waiting) extra.push({ label: "Waiting charges", value: o.waiting.amount !== null ? rupees(o.waiting.amount) : "Applies" });
  return { included, extra };
}

/** Every fare line, then subtotal, discount (only above 0), GST with its percent, and the total (`total={false}` when the total is shown elsewhere). */
export function FareLines({ option: o, total = true, taxNote }: { option: QuoteOption; total?: boolean; taxNote?: ReactNode }) {
  const price = o.total ?? o.fare;
  return (
    <dl className="text-sm">
      {o.lines.map((l) => (
        <FareRow key={l.label} label={l.label} value={rupees(l.amount)} />
      ))}
      {o.fare !== null && <FareRow label="Subtotal" value={rupees(o.fare)} />}
      {(o.discount ?? 0) > 0 && <FareRow label="Discount" value={`-${rupees(o.discount)}`} />}
      {o.tax !== null && <FareRow label={<>{o.gstPercent !== null ? `GST (${o.gstPercent}%)` : "GST"}{taxNote}</>} value={rupees(o.tax)} />}
      {total && price !== null && <FareRow label="Total" value={rupees(price)} strong />}
    </dl>
  );
}

/** The "View fare breakdown" section. Nothing when the quote has no fare. */
export function FareBreakdown({ option: o }: { option: QuoteOption }) {
  if (o.lines.length === 0 && (o.total ?? o.fare) === null) return null;
  return (
    <details className="group min-w-0">
      <summary className={summaryClass}>
        View fare breakdown
        <Icon icon={ChevronDown} className="shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 px-1">
        <FareLines option={o} />
      </div>
    </details>
  );
}

/** The "View inclusions & exclusions" section. Nothing when the quote states none. */
export function Inclusions({ option: o }: { option: QuoteOption }) {
  const { included, extra } = inclusions(o);
  if (included.length === 0 && extra.length === 0) return null;
  return (
    <details className="group min-w-0">
      <summary className={summaryClass}>
        View inclusions &amp; exclusions
        <Icon icon={ChevronDown} className="shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 space-y-4 px-1 text-sm">
        <RowList title="Included" rows={included} icon={Check} iconClass="text-brand-text" />
        <RowList title="Excluded or extra" rows={extra} icon={X} iconClass="text-destructive" />
      </div>
    </details>
  );
}

export function FareRow({ label, value, strong }: { label: ReactNode; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 border-b py-2.5 last:border-b-0 ${strong ? "text-base font-bold" : ""}`}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="shrink-0 font-medium">{value}</dd>
    </div>
  );
}

function RowList({ title, rows, icon, iconClass }: { title: string; rows: Row[]; icon: typeof Check; iconClass: string }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-2">
            <Icon icon={icon} className={`mt-0.5 shrink-0 ${iconClass}`} />
            <span className="min-w-0 break-words">
              {r.label}
              {r.value && <> <strong>({r.value})</strong></>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
