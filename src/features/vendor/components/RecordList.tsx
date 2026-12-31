import Link from "next/link";
import { rowActionClass } from "@/features/admin/components/DataTable";
import { RecordView } from "@/features/admin/components/RecordView";
import { hasContent, type Records } from "../utils/earnings";

type Props = Records & {
  empty: string;
  /** The address of one record's own page, for records that have a reference. */
  href?: (reference: string) => string;
};

/** The records of an earnings or settlements answer, each with every field the API sent. */
export default function RecordList({ rows, rest, empty, href }: Props) {
  return (
    <>
      {hasContent(rest) && (
        <div className="panel min-w-0 p-4 sm:p-6">
          <RecordView data={rest} />
        </div>
      )}
      {rows &&
        (rows.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((row, i) => (
              <li key={row.reference ? `${row.reference}-${i}` : i} className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-xs">
                <div className="flex-1">
                  <RecordView data={row.data} />
                </div>
                {href && row.reference && (
                  <div className="mt-4 flex border-t pt-3">
                    <Link className={`${rowActionClass} flex-1`} href={href(row.reference)}>
                      Open
                    </Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ))}
    </>
  );
}
