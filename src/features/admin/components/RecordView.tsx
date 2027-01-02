import type { ReactNode } from "react";
import { Chip } from "@/components/common/Chip";
import { cell } from "@/features/admin/utils/rows";
import { statusTone } from "./DataTable";
import { formatDateLong, formatWhen } from "@/shared/utils/format-date";
import { rupees } from "@/shared/utils/format-currency";
import { labelFromKey } from "@/shared/utils/format-text";
import { pretty } from "@/features/admin/utils/rows";
import { isObj } from "@/shared/utils/pick";

/** Internal ids that mean nothing to a reader, and private photo links (shown as pictures, never as text). */
const HIDDEN = new Set(["actorUserId", "photoUrl"]);

/** Short names that are written in capitals. */
const LABELS: Record<string, string> = { pan: "PAN", gstin: "GSTIN", ifsc: "IFSC", upiId: "UPI ID" };

/** One scalar value: statuses as chips, "...At" as dates, "total" as rupees, enum words as words. */
function scalar(key: string, v: unknown): ReactNode {
  if (key === "status" && typeof v === "string" && v) return <Chip tone={statusTone(v)}>{pretty(v)}</Chip>;
  // Status history: "at" is a time; "from", "to" and "actorType" can be one-word values ("cancelled").
  if (/At$|^at$|^effective(From|Until)$/.test(key) && typeof v === "string") return formatWhen(v);
  // Calendar days (licence expiry, date of birth): the date only, no time.
  if (/Expiry$|IssueDate$|^dateOfBirth$/.test(key) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return formatDateLong(v.slice(0, 10));
  if (/^(from|to|actorType)$/.test(key) && typeof v === "string" && v) return pretty(v);
  if (/^total$/.test(key) && typeof v === "number") return rupees(v);
  if (typeof v === "string" && /^[a-z]+(_[a-z]+)+$/.test(v)) return pretty(v);
  return cell(v);
}

function Fields({ data, depth }: { data: Record<string, unknown>; depth: number }) {
  return (
    <dl className={depth === 0 ? "grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2" : "grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2"}>
      {Object.entries(data).filter(([k]) => !HIDDEN.has(k)).map(([k, v]) => {
        const nested = isObj(v) || (Array.isArray(v) && v.some(isObj));
        return (
          <div key={k} className={`min-w-0 ${nested ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs font-medium text-muted-foreground">{LABELS[k] ?? labelFromKey(k)}</dt>
            <dd className="mt-0.5 min-w-0 break-words font-medium [overflow-wrap:anywhere]">
              {isObj(v) ? (
                <div className="mt-1 rounded-xl bg-muted/50 p-3">
                  <Fields data={v} depth={depth + 1} />
                </div>
              ) : Array.isArray(v) && v.some(isObj) ? (
                <div className="mt-1 space-y-2">
                  {v.map((item, i) => (
                    <div key={i} className="rounded-xl bg-muted/50 p-3">
                      {isObj(item) ? <Fields data={item} depth={depth + 1} /> : cell(item)}
                    </div>
                  ))}
                </div>
              ) : (
                scalar(k, v)
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Shows one API record as labelled fields. Nested objects become indented groups, never raw JSON. */
export function RecordView({ data }: { data: unknown }) {
  if (!isObj(data)) return <p className="text-sm text-muted-foreground">{cell(data)}</p>;
  return <Fields data={data} depth={0} />;
}
