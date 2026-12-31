"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { useVendorSettlement } from "../hooks/use-vendor-earnings";
import { hasContent } from "../utils/earnings";

export default function VendorSettlement({ reference }: { reference: string }) {
  const v = useVendorSettlement(reference);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settlement"
        back={
          <Link href="/vendor/settlements" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All settlements
          </Link>
        }
      />

      {v.loading || v.error ? (
        <div className="panel p-4 sm:p-6">
          {v.loading ? <AdminLoading /> : <AdminError message={v.error} onRetry={v.reload} />}
        </div>
      ) : !hasContent(v.data) ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No settlement details
        </p>
      ) : (
        <div className="panel min-w-0 p-4 sm:p-6">
          <RecordView data={v.data} />
        </div>
      )}
    </div>
  );
}
