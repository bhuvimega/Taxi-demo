"use client";

import { useQuery } from "@tanstack/react-query";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { ReportData } from "@/features/admin/components/ReportData";
import type { DateRange } from "@/features/admin/hooks/use-date-range";
import { errorMessage } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { vendorQueries, type VendorReport } from "../api/vendor.queries";

/** One of the vendor's dashboard or report answers for a date range. */
export function VendorFigures({ report, range }: { report: VendorReport; range: DateRange }) {
  const enabled = useAuthStatus("customer") === "in";
  const q = useQuery({ ...vendorQueries.report(report, range), enabled });

  if (q.isPending) return <AdminLoading rows={3} />;
  if (q.isError) return <AdminError message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  return <ReportData data={q.data} />;
}
