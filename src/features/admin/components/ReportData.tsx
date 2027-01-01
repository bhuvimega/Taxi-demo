import { DataTable } from "./DataTable";
import { readReport } from "../utils/report";

/** A dashboard or report answer: its numbers as cards and its lists as tables. */
export function ReportData({ data, empty = "Nothing to show for these dates." }: { data: unknown; empty?: string }) {
  const { figures, tables } = readReport(data);
  if (figures.length === 0 && tables.length === 0)
    return <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">{empty}</p>;

  return (
    <div className="space-y-5">
      {figures.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label} className="panel min-w-0 p-4">
              <dt className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{f.label}</dt>
              <dd className="text-xl font-bold tabular-nums [overflow-wrap:anywhere]">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {tables.map((t) => (
        <section key={t.title} className="min-w-0 space-y-3">
          {t.title && <h3 className="font-semibold">{t.title}</h3>}
          <div className={t.columns.length > 7 ? "" : "xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card"}>
            {/* More than seven columns would not fit across, so they stay as cards. */}
            <DataTable rows={t.rows} preferred={t.columns} max={t.columns.length} wrap={t.columns} cards={t.columns.length > 7} />
          </div>
        </section>
      ))}
    </div>
  );
}
