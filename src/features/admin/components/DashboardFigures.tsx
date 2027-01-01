"use client";

import { AdminError, AdminLoading } from "./AdminState";
import { RangeForm } from "./RangeForm";
import { ReportData } from "./ReportData";
import { useAdminQuery } from "../hooks/use-admin";
import { useDateRange } from "../hooks/use-date-range";
import { GOCABXI_API } from "@/shared/endpoints";

/** The API's own dashboard figures for a date range. */
export function DashboardFigures() {
  const dates = useDateRange();
  const figures = useAdminQuery(GOCABXI_API.admin.dashboard, dates.range);

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="figures">
      <h2 id="figures" className="font-semibold">Figures for a date range</h2>
      <RangeForm {...dates} />
      {figures.loading ? <AdminLoading rows={3} /> : figures.error ? <AdminError message={figures.error} onRetry={figures.reload} /> : <ReportData data={figures.data} />}
    </section>
  );
}
