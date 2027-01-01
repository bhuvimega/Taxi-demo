import { readBill } from "@/features/admin/utils/billing";
import { RecordView } from "@/features/admin/components/RecordView";

/** A fare, invoice or credit note: its money lines in rupees, then everything else the API sent. */
export function BillCard({ data }: { data: unknown }) {
  const { lines, rest } = readBill(data);

  return (
    <>
      {lines.length > 0 && (
        <dl>
          {lines.map(({ label, value, strong }, i) => (
            <div key={`${label}-${i}`} className="flex items-start justify-between gap-x-6 border-b py-3 text-sm last:border-b-0">
              <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
              <dd className={`shrink-0 text-right ${strong ? "text-base font-bold" : "font-medium"}`}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {Object.keys(rest).length > 0 && (
        <div className={lines.length > 0 ? "mt-4 border-t pt-4" : ""}>
          <RecordView data={rest} />
        </div>
      )}
    </>
  );
}
