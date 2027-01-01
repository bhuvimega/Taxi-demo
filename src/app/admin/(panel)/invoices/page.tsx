"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { useAdminQuery } from "@/features/admin";
import { billList } from "@/features/admin/utils/billing";
import { GOCABXI_API } from "@/shared/endpoints";

export default function Page() {
  const { data, loading, error, reload } = useAdminQuery(GOCABXI_API.admin.invoices);
  const { rows, unread } = billList(data, "invoices");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoices"
        description="Invoices generated for completed trips."
      />
      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <AdminError message="The list could not be read." onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            preferred={["number", "reference", "customer", "amount", "issuedAt"]}
            empty="No invoices yet."
            actions={(row) =>
              typeof row.number === "string" ? (
                <Link className={rowActionClass} href={`/admin/invoices/${encodeURIComponent(row.number)}`}>
                  Open
                </Link>
              ) : null
            }
          />
        )}
      </div>
    </div>
  );
}
