"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use } from "react";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { BookingDetail } from "@/features/admin/components/BookingDetail";
import { statusFields } from "@/features/admin/schemas/specs";
import { useAdminAction, useAdminQuery } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const path = `admin/bookings/${encodeURIComponent(reference)}`;
  const { data, loading, error, reload } = useAdminQuery(path);
  const change = useAdminAction();

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Booking ${reference}`}
        back={
          <Link href="/admin/bookings" className="link-muted inline-flex min-h-10 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All bookings
          </Link>
        }
      />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : (
        <BookingDetail data={data} />
      )}

      <div className="panel p-4 sm:p-6">
        <h2 className="mb-1 font-semibold">Change status</h2>
        <p className="mb-4 text-sm text-muted-foreground">The API decides which moves are allowed and will explain if one is refused.</p>
        <EntityForm
          spec={statusFields}
          submitLabel="Update status"
          onSubmit={(payload) => change.mutateAsync({ path: `${path}/status`, body: payload })}
          onDone={reload}
        />
      </div>
    </div>
  );
}
