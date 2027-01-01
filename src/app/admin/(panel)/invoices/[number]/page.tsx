"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use } from "react";
import { BillCard } from "@/features/admin/components/BillCard";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RaiseCreditNote } from "@/features/admin/components/RaiseCreditNote";
import { useAdminQuery } from "@/features/admin";
import { GOCABXI_API } from "@/shared/endpoints";
import { isObj } from "@/shared/utils/pick";

export default function Page({ params }: { params: Promise<{ number: string }> }) {
  const number = decodeURIComponent(use(params).number);
  const { data, loading, error, reload } = useAdminQuery(GOCABXI_API.admin.invoice(number));
  const loaded = !loading && !error && isObj(data) && Object.keys(data).length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Invoice ${number}`}
        back={
          <Link href="/admin/invoices" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All invoices
          </Link>
        }
      />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : !loaded ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No invoice details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <BillCard data={data} />
          </div>

          <RaiseCreditNote number={number} />
        </>
      )}
    </div>
  );
}
