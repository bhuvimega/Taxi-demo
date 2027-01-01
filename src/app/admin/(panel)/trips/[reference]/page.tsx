"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use } from "react";
import { RecordView } from "@/features/admin/components/RecordView";
import { completeTripFields, requiredReasonFields, startTripFields } from "@/features/admin/schemas/specs";
import { useAdminTrip } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RecordActions, type RecordAction } from "@/features/admin/components/RecordActions";
import { TripRoute } from "@/features/admin/components/TripRoute";
import { isObj } from "@/shared/utils/pick";

/** POST /admin/bookings/{reference}/trip/<key>. Each one needs a reason. */
const ACTIONS: RecordAction[] = [
  { key: "resolve-exception", label: "Resolve exception", tone: "neutral", spec: requiredReasonFields },
  { key: "start", label: "Start trip", tone: "go", spec: startTripFields },
  { key: "complete", label: "Complete trip", tone: "go", spec: completeTripFields },
];

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  const reference = decodeURIComponent(use(params).reference);
  const { path, shown, loading, error, reload, allowed, exceptionsError, reloadExceptions } = useAdminTrip(reference);
  const actions = ACTIONS.filter((a) => allowed.includes(a.key));

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Trip ${reference}`}
        back={
          <Link href="/admin/trips" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All trips
          </Link>
        }
      />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : !isObj(shown) || Object.keys(shown).length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No trip details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={shown} />
          </div>

          <TripRoute reference={reference} />

          {exceptionsError && <AdminError message={exceptionsError} onRetry={reloadExceptions} />}

          {actions.length > 0 && <RecordActions actions={actions} path={path} name={reference} />}
        </>
      )}
    </div>
  );
}
