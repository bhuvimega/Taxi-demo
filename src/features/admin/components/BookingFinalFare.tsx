"use client";

import { useState } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { BillCard } from "@/features/admin/components/BillCard";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { adjustFareFields } from "@/features/admin/schemas/specs";
import { useAdminFinalFare } from "../hooks/use-admin-pages";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { errorMessage } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";

/** One booking's final fare, with "Adjust fare" and "Generate invoice". The API has the last word on both. */
export function BookingFinalFare({ reference, status }: { reference: string; status: string | null }) {
  const fare = useAdminFinalFare(reference);
  const save = useAdminSave();
  const invoice = useAdminSave();
  const [open, setOpen] = useState<"adjust" | "invoice" | null>(null);
  const [done, setDone] = useState(""); // the success message of the last action
  const completed = status === "trip_completed";
  const close = () => setOpen(null);
  const show = (next: "adjust" | "invoice") => {
    setDone("");
    invoice.reset();
    setOpen(next);
  };

  return (
    <section className="panel min-w-0 p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">Final fare</h2>
      {fare.loading ? (
        <AdminLoading rows={2} />
      ) : fare.error ? (
        <AdminError message={fare.error} onRetry={fare.reload} />
      ) : fare.none || fare.data === null ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {fare.none || "No final fare yet"}
        </p>
      ) : (
        <BillCard data={fare.data} />
      )}

      <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap">
        <Button size="none" className="h-11 rounded-xl px-5" onClick={() => show("adjust")}>
          Adjust fare
        </Button>
        <Button size="none" className="h-11 rounded-xl px-5" disabled={!completed || invoice.isPending} onClick={() => show("invoice")}>
          {invoice.isPending ? "Generating..." : "Generate invoice"}
        </Button>
      </div>
      {!completed && <p className="mt-2 text-xs text-muted-foreground">An invoice can be generated when the trip is completed.</p>}
      <FormError className="mt-3">{invoice.isError ? errorMessage(invoice.error) : ""}</FormError>
      {done && (
        <p role="status" className="mt-3 rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}

      {open === "adjust" && (
        <AdminModal title={`Adjust fare: ${reference}`} onClose={close}>
          {/* Phones: each tick box row is a full tap target. */}
          <div className="[&_fieldset_label]:min-h-11">
            <EntityForm
              spec={adjustFareFields}
              submitLabel="Adjust fare"
              onSubmit={({ waive, ...rest }) =>
                save.mutateAsync({
                  method: "POST",
                  path: GOCABXI_API.admin.finalFare(reference),
                  body: Array.isArray(waive) && waive.length > 0 ? { ...rest, waive } : rest,
                })
              }
              onDone={() => {
                setDone("Fare adjusted.");
                close();
              }}
              onCancel={close}
            />
          </div>
        </AdminModal>
      )}

      {open === "invoice" && (
        <AdminModal title="Generate invoice" onClose={close}>
          <p className="text-sm text-muted-foreground">Generate the invoice for booking {reference}?</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <Button
              size="none"
              className="h-11 w-full rounded-xl px-6 sm:w-auto"
              onClick={() => {
                close(); // first, so it cannot be confirmed twice
                invoice.mutate(
                  { method: "POST", path: GOCABXI_API.admin.bookingInvoice(reference), body: undefined },
                  { onSuccess: () => setDone("Invoice generated. It is listed under Invoices.") },
                );
              }}
            >
              Confirm
            </Button>
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto" onClick={close}>
              Cancel
            </Button>
          </div>
        </AdminModal>
      )}
    </section>
  );
}
