import { useState, type ReactNode } from "react";
import { cell, pickColumns, pretty, type Row } from "@/features/admin/utils/rows";
import { Chip, type ChipTone } from "@/components/common/Chip";
import { Button } from "@/components/common/Button";
import { rupees } from "@/shared/utils/format-currency";
import { formatDateLong, formatWhen } from "@/shared/utils/format-date";
import { labelFromKey } from "@/shared/utils/format-text";
import { get } from "@/shared/utils/pick";

type Props = {
  rows: Row[];
  preferred: string[];
  actions?: (row: Row) => ReactNode;
  empty?: string;
  /** Rows per page. A list with more rows than this gets Previous / Next. Default 10. */
  pageSize?: number;
  /** The most columns shown. Default 7. */
  max?: number;
  /** Columns whose text wraps to two lines in the table, so a list with many columns still fits. */
  wrap?: string[];
  /** Cards at every width, for lists too wide for a table. */
  cards?: boolean;
};

/** The chip colour for a status value (booking, payment, vendor and driver statuses). */
export const statusTone = (value: string): ChipTone => {
  if (/cancel|fail|reject|suspend|deactivat/.test(value)) return "danger";
  if (/pending|initiated|draft|submitted|review/.test(value)) return "highlight";
  if (/refund/.test(value)) return "muted";
  return "soft";
};

/** Vehicle fields headed as the form names them, and left empty (not "-") when the API sends no value. */
const VEHICLE_LABELS: Record<string, string> = { luggageCapacity: "Luggage (bags)", fuelTypes: "Fuel types" };
const isBlank = (column: string, row: Row) => column in VEHICLE_LABELS && String(get(row, column) ?? "") === "";

/** One value for a table cell. A column can be a path ("fare.total"). "status" is a coloured chip, "...At" is a date, "...total" is rupees. */
const show = (column: string, row: Row): ReactNode => {
  const value = get(row, column);
  if (isBlank(column, row)) return null;
  if (column === "status" && typeof value === "string" && value !== "")
    return <Chip tone={statusTone(value)}>{pretty(value)}</Chip>;
  if (/At$/.test(column))
    return formatWhen(typeof value === "string" ? value : null);
  if (/Expiry$/.test(column) && typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value))
    return formatDateLong(value.slice(0, 10));
  if (/(^|\.)total$/.test(column) && typeof value === "number")
    return rupees(value);
  if (typeof value === "string" && /^[a-z]+(_[a-z]+)+$/.test(value)) return pretty(value);
  // A list of words ("one_way, airport") reads like a single enum word: "One way, Airport".
  if (Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === "string" && /^[a-z]+(_[a-z]+)*$/.test(v)))
    return value.map((v) => pretty(v)).join(", ");
  return cell(value);
};

/** Long text (addresses) gets a full-width row in a phone card instead of a cramped half column. */
const isLong = (column: string, row: Row) => {
  const v = get(row, column);
  return typeof v === "string" && v.length > 24 && column !== "status";
};

/** Address-like columns and fuel lists wrap to two lines in the table instead of being cut to one. */
const isAddress = (column: string) => /address|fuelTypes|^rules$/i.test(column);

/** Shorter headings, so wide lists (drivers, fleet) fit a laptop screen. */
const SHORT_LABELS: Record<string, string> = { "vendor.displayName": "Vendor", licenseCategory: "Category", registrationNumber: "Reg. number", vehicleType: "Type", noShowChargePercent: "No-show %", appliesTo: "Trip type", gst: "GST" };

const label = (column: string) => VEHICLE_LABELS[column] ?? SHORT_LABELS[column] ?? labelFromKey(column.replace(/\./g, " "));

const keyOf = (row: Row, i: number) =>
  String(row.id ?? row.key ?? row.reference ?? i);

export function DataTable({
  rows,
  preferred,
  actions,
  empty = "Nothing here yet.",
  pageSize = 10,
  max,
  wrap = [],
  cards = false,
}: Props) {
  const [page, setPage] = useState(0);
  const columns = pickColumns(rows, preferred, max);
  const wraps = (column: string) => isAddress(column) || wrap.includes(column);
  if (rows.length === 0)
    return (
      <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
        {empty}
      </p>
    );

  // Paging is only on the rows already loaded. Short lists are shown whole, as before.
  const paged = pageSize > 0 && rows.length > pageSize;
  const at = paged ? Math.min(page, Math.ceil(rows.length / pageSize) - 1) : 0;
  const start = at * pageSize;
  const shown = paged ? rows.slice(start, start + pageSize) : rows;

  return (
    <>
      {/* Phones and tablets: one card per row, like a mobile app list. */}
      <ul className={`grid gap-3 sm:grid-cols-2 ${cards ? "xl:grid-cols-3" : "xl:hidden"}`}>
        {shown.map((row, i) => (
          <li key={keyOf(row, i)} className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-xs">
            <p className="break-words text-base font-semibold">{show(columns[0], row)}</p>
            <dl className="mt-3 grid flex-1 grid-cols-2 content-start gap-x-3 gap-y-3 text-sm">
              {columns.slice(1).filter((c) => !isBlank(c, row)).map((c) => (
                <div key={c} className={isLong(c, row) ? "col-span-2 min-w-0" : "min-w-0"}>
                  <dt className="text-xs font-medium text-muted-foreground">{label(c)}</dt>
                  <dd className={`break-words [overflow-wrap:anywhere] ${c === "comment" ? "line-clamp-2" : ""}`}>{show(c, row)}</dd>
                </div>
              ))}
            </dl>
            {actions && (
              <div className="mt-4 flex border-t pt-3 [&>*]:flex-1">
                {actions(row)}
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* Desktops: the table. */}
      <div className={`hidden max-h-[70dvh] overflow-auto ${cards ? "" : "xl:block"}`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => (
                <th key={c} scope="col" className="sticky top-0 whitespace-nowrap border-b bg-muted px-2 py-3 font-semibold">
                  {label(c)}
                </th>
              ))}
              {actions && <th className="sticky right-0 top-0 border-b bg-muted px-3 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr
                key={keyOf(row, i)}
                className="border-b transition-colors last:border-0 hover:bg-muted/40"
              >
                {columns.map((c) => (
                  <td key={c} className={/At$/.test(c) || wraps(c) ? (wraps(c) ? "max-w-44 px-2 py-3" : "px-2 py-3") : `${/^(make|model)$/.test(c) ? "max-w-24" : "max-w-32"} truncate px-2 py-3`} title={typeof get(row, c) === "string" ? String(get(row, c)) : undefined}>
                    {wraps(c) ? <div className="line-clamp-2 [overflow-wrap:anywhere]">{show(c, row)}</div> : show(c, row)}
                  </td>
                ))}
                {actions && (
                  <td className="sticky right-0 whitespace-nowrap bg-card px-3 py-3 text-right">
                    {actions(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paged && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 xl:mt-0 xl:border-t xl:px-4 xl:py-3">
          <p className="text-sm text-muted-foreground">
            Showing {start + 1}-{Math.min(start + pageSize, rows.length)} of {rows.length}
          </p>
          <div className="flex w-full gap-3 sm:w-auto">
            <Button size="none" className="h-11 flex-1 rounded-xl px-5 sm:flex-none" disabled={at === 0} onClick={() => setPage(at - 1)}>
              Previous
            </Button>
            <Button size="none" className="h-11 flex-1 rounded-xl px-5 sm:flex-none" disabled={start + pageSize >= rows.length} onClick={() => setPage(at + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

/** Class for a row action (Edit, Open): a filled button, a roomy tap target on phones and compact on desktops. */
export const rowActionClass =
  "focus-ring inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-light px-4 text-sm font-semibold text-brand-text transition-colors hover:bg-brand-light/70 xl:px-3";
