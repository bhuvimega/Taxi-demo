import type { ReactNode } from "react";
import { cell, pickColumns, type Row } from "@/features/admin/utils/rows";
import { Chip, type ChipTone } from "@/components/common/Chip";
import { rupees } from "@/shared/utils/format-currency";
import { formatWhen } from "@/shared/utils/format-date";
import { humanize, labelFromKey } from "@/shared/utils/format-text";
import { get } from "@/shared/utils/pick";

type Props = {
  rows: Row[];
  preferred: string[];
  actions?: (row: Row) => ReactNode;
  empty?: string;
};

/** The chip colour for a status value (booking and payment statuses). */
const statusTone = (value: string): ChipTone => {
  if (/cancel|fail/.test(value)) return "danger";
  if (/pending|initiated/.test(value)) return "highlight";
  if (/refund/.test(value)) return "muted";
  return "soft";
};

/** One value for a table cell. A column can be a path ("fare.total"). "status" is a coloured chip, "...At" is a date, "...total" is rupees. */
const show = (column: string, row: Row): ReactNode => {
  const value = get(row, column);
  if (column === "status" && typeof value === "string" && value !== "")
    return <Chip tone={statusTone(value)}>{humanize(value)}</Chip>;
  if (/At$/.test(column))
    return formatWhen(typeof value === "string" ? value : null);
  if (/(^|\.)total$/.test(column) && typeof value === "number")
    return rupees(value);
  return cell(value);
};

const label = (column: string) => labelFromKey(column.replace(/\./g, " "));

const keyOf = (row: Row, i: number) =>
  String(row.id ?? row.key ?? row.reference ?? i);

export function DataTable({
  rows,
  preferred,
  actions,
  empty = "Nothing here yet.",
}: Props) {
  const columns = pickColumns(rows, preferred);
  if (rows.length === 0)
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {empty}
      </p>
    );

  return (
    <>
      {/* Phones and tablets: one card per row, like a mobile app list. */}
      <ul className="space-y-3 lg:hidden">
        {rows.map((row, i) => (
          <li key={keyOf(row, i)} className="rounded-xl bg-muted/40 p-4">
            <p className="break-words font-semibold">{show(columns[0], row)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {columns.slice(1).map((c) => (
                <div key={c} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label(c)}</dt>
                  <dd className="break-words">{show(c, row)}</dd>
                </div>
              ))}
            </dl>
            {actions && (
              <div className="mt-3 border-t pt-3 text-right">
                {actions(row)}
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* Desktops: the table. */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => (
                <th key={c} className="px-3 py-2.5 font-semibold">
                  {label(c)}
                </th>
              ))}
              {actions && <th className="px-3 py-2.5" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={keyOf(row, i)}
                className="border-b transition-colors last:border-0 hover:bg-muted/40"
              >
                {columns.map((c) => (
                  <td key={c} className="whitespace-nowrap px-3 py-3">
                    {show(c, row)}
                  </td>
                ))}
                {actions && (
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    {actions(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
