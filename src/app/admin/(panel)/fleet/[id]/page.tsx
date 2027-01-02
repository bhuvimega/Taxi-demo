"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use } from "react";
import { RecordView } from "@/features/admin/components/RecordView";
import { reasonFields, requiredReasonFields } from "@/features/admin/schemas/specs";
import { useAdminVehicle } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RecordActions, type RecordAction } from "@/features/admin/components/RecordActions";
import { get, isObj, str } from "@/shared/utils/pick";
import { Photo } from "@/features/photos/components/Photo";
import { photoOf } from "@/features/photos/utils/photo";
import AdminDocuments from "@/features/documents/components/AdminDocuments";

/** POST /admin/vehicles/{id}/<key>. Turning a vehicle away needs a reason. */
const ACTIONS: RecordAction[] = [
  { key: "approve", label: "Approve", tone: "go", spec: reasonFields },
  { key: "reactivate", label: "Reactivate", tone: "go", spec: reasonFields },
  { key: "reject", label: "Reject", tone: "stop", spec: requiredReasonFields },
  { key: "suspend", label: "Suspend", tone: "stop", spec: requiredReasonFields },
  { key: "deactivate", label: "Deactivate", tone: "stop", spec: requiredReasonFields },
];

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const path = `admin/vehicles/${encodeURIComponent(id)}`;
  const { data, shown, loading, error, reload } = useAdminVehicle(path);
  const name = str(get(data, "registrationNumber")) ?? "Vehicle";

  return (
    <div className="space-y-5">
      <PageHeader
        title={name}
        back={
          <Link href="/admin/fleet" className="link-muted inline-flex min-h-10 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All vehicles
          </Link>
        }
      />

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : !isObj(data) || Object.keys(data).length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No vehicle details
        </p>
      ) : (
        <>
          <section className="panel flex min-w-0 justify-center p-4 sm:justify-start sm:p-6" aria-label="Photo">
            <Photo kind="vehicle" name={name} url={photoOf(data)} reload={reload} />
          </section>

          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={shown} />
          </div>

          <AdminDocuments ownerType="vehicle" ownerId={id} />

          <RecordActions actions={ACTIONS} path={path} name={name} />
        </>
      )}
    </div>
  );
}
