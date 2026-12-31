"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { requiredReasonFields } from "@/features/admin/schemas/specs";
import { useVendorOffer } from "../hooks/use-vendor-offers";
import AssignForm from "./AssignForm";
import OfferAssignment from "./OfferAssignment";
import OfferSummary from "./OfferSummary";

export default function VendorOffer({ id }: { id: string }) {
  const v = useVendorOffer(id);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Offer"
        back={
          <Link href="/vendor/offers" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All offers
          </Link>
        }
      />

      {v.success && (
        <p role="status" className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-text">
          {v.success}
        </p>
      )}
      <FormError>{v.actionError}</FormError>

      {v.loading || v.error ? (
        <div className="panel p-4 sm:p-6">
          {v.loading ? <AdminLoading /> : <AdminError message={v.error} onRetry={v.reload} />}
        </div>
      ) : v.empty ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No offer details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <OfferSummary offer={v.offer} now={v.now} />
          </div>

          {v.open && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="none" className="h-11 rounded-xl px-8" disabled={v.sending} onClick={() => v.ask("accept")}>
                Accept
              </Button>
              <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-8 text-background hover:bg-destructive/90" disabled={v.sending} onClick={() => v.ask("reject")}>
                Reject
              </Button>
            </div>
          )}

          {(v.offer.status === "accepted" || v.offer.assignment.assigned) && (
            <section className="panel min-w-0 p-4 sm:p-6">
              <h2 className="mb-3 font-semibold">Assignment</h2>
              <OfferAssignment assignment={v.offer.assignment} />
              {v.canAssign && (
                <Button size="none" className="mt-4 h-11 w-full rounded-xl px-5 sm:w-auto" disabled={v.sending} onClick={() => v.ask("assign")}>
                  Assign driver and vehicle
                </Button>
              )}
              {v.canChange && (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <Button size="none" className="h-11 rounded-xl px-5" disabled={v.sending} onClick={() => v.ask("reassign")}>
                    Reassign
                  </Button>
                  <Button variant="light" size="none" className="h-11 rounded-xl bg-destructive px-5 text-background hover:bg-destructive/90" disabled={v.sending} onClick={() => v.ask("release")}>
                    Release booking
                  </Button>
                </div>
              )}
            </section>
          )}

          {Object.keys(v.offer.rest).length > 0 && (
            <div className="panel min-w-0 p-4 sm:p-6">
              <h2 className="mb-3 font-semibold">More details</h2>
              <RecordView data={v.offer.rest} />
            </div>
          )}
        </>
      )}

      {v.action === "accept" && v.open && (
        <AdminModal title="Accept offer" onClose={v.close}>
          <p className="text-sm text-muted-foreground">Accept this booking? You will need to assign a driver and vehicle.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <Button size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" onClick={v.accept}>
              Confirm
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" onClick={v.close}>
              Cancel
            </Button>
          </div>
        </AdminModal>
      )}

      {v.action === "reject" && v.open && (
        <AdminModal title="Reject offer" onClose={v.close}>
          <EntityForm spec={requiredReasonFields} submitLabel="Reject" onSubmit={v.reject} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "assign" && v.canAssign && (
        <AdminModal title="Assign driver and vehicle" onClose={v.close}>
          <p className="mb-5 text-sm text-muted-foreground">The customer will be told who is coming.</p>
          <AssignForm submitLabel="Assign" onSubmit={v.assign} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "reassign" && v.canChange && (
        <AdminModal title="Reassign" onClose={v.close}>
          <AssignForm reasonRequired submitLabel="Reassign" onSubmit={v.reassign} onCancel={v.close} />
        </AdminModal>
      )}

      {v.action === "release" && v.canChange && (
        <AdminModal title="Release booking" onClose={v.close}>
          <p className="mb-5 text-sm text-muted-foreground">Release this booking? GoCabxi will offer it to another vendor.</p>
          <EntityForm spec={requiredReasonFields} submitLabel="Release booking" onSubmit={v.release} onCancel={v.close} />
        </AdminModal>
      )}
    </div>
  );
}
