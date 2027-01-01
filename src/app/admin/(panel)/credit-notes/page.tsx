"use client";
import Link from "next/link";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { adminFile, useAdminQuery } from "@/features/admin";
import { billList } from "@/features/admin/utils/billing";
import { FileButton } from "@/components/common/FileButton";
import { GOCABXI_API } from "@/shared/endpoints";
import { saveFile } from "@/shared/utils/open-file";

export default function Page() {
  const { data, loading, error, reload } = useAdminQuery(GOCABXI_API.admin.creditNotes);
  const { rows, unread } = billList(data, "creditNotes");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Credit notes"
        description="Money taken off invoices."
        actions={
          <FileButton
            label="Download CSV"
            className="h-11 rounded-xl px-5"
            run={() => saveFile(() => adminFile(GOCABXI_API.admin.creditNotesCsv), "credit-notes.csv")}
          />
        }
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
            preferred={["number", "invoice", "reference", "amount", "reason", "issuedAt"]}
            empty="No credit notes yet."
            actions={(row) =>
              typeof row.number === "string" ? (
                <Link className={rowActionClass} href={`/admin/credit-notes/${encodeURIComponent(row.number)}`}>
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
