"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use } from "react";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { BookingDetail } from "@/features/admin/components/BookingDetail";
import { BookingDispatch } from "@/features/admin/components/BookingDispatch";
import { BookingFinalFare } from "@/features/admin/components/BookingFinalFare";
import { BookingChanges } from "@/features/admin/components/BookingChanges";
import { BookingReschedule } from "@/features/admin/components/BookingReschedule";
import { statusFields } from "@/features/admin/schemas/specs";
import { useAdminAction, useAdminFinalFare, useAdminQuery } from "@/features/admin";
import { readBill } from "@/features/admin/utils/billing";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { cell, pretty, type Row } from "@/features/admin/utils/rows";
import { Chip } from "@/components/common/Chip";
import { formatWhen } from "@/shared/utils/format-date";
import { isObj, pick, str } from "@/shared/utils/pick";

/** The fields the Payments page reads, formatted as its table does. A field the API did not send is left out. */
function paymentLines(p: Row) {
  const word = (v: unknown) => (typeof v === "string" && /^[a-z]+(_[a-z]+)+$/.test(v) ? pretty(v) : cell(v));
  const status = str(p.status);
  return [
    { label: "Reference", raw: p.reference, value: word(p.reference) },
    { label: "Status", raw: p.status, value: status ? <Chip tone={statusTone(status)}>{pretty(status)}</Chip> : word(p.status) },
    { label: "Amount", raw: p.amount, value: word(p.amount) },
    { label: "Method", raw: p.method, value: word(p.method) },
    { label: "Created at", raw: p.createdAt, value: formatWhen(str(p.createdAt)) },
  ].filter((line) => line.raw !== undefined && line.raw !== null && line.raw !== "");
}

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const path = `admin/bookings/${encodeURIComponent(reference)}`;
  const { data, loading, error, reload } = useAdminQuery(path);
  const change = useAdminAction();
  const payments = useAdminQuery("admin/payments", { reference });
  // The same request as the "Final fare" section below (one query), so "Adjust fare" refreshes the header too.
  const fare = useAdminFinalFare(reference);
  const status = str(pick(data, ["status", "bookingStatus"]));
  const completed = ["trip_completed", "invoice_generated", "settled"].includes(status ?? "");
  const finalTotal = completed && !fare.error && !fare.none ? readBill(fare.data).lines.find((l) => l.label === "Total")?.value : undefined;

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
      ) : data === null || (isObj(data) && Object.keys(data).length === 0) ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No booking details
        </p>
      ) : (
        <BookingDetail data={data} finalTotal={finalTotal} />
      )}

      <BookingReschedule reference={reference} data={data} status={status} />

      <section className="panel min-w-0 p-4 sm:p-6">
        <h2 className="mb-1 font-semibold">Payments</h2>
        {payments.loading ? (
          <AdminLoading rows={2} />
        ) : payments.error ? (
          <AdminError message={payments.error} onRetry={payments.reload} />
        ) : payments.rows.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
            No payments yet
          </p>
        ) : (
          <ul className="divide-y">
            {payments.rows.map((p, i) => (
              <li key={String(p.id ?? p.reference ?? i)}>
                <dl>
                  {paymentLines(p).map(({ label, value }) => (
                    <div key={label} className="flex items-start justify-between gap-x-6 border-b py-3 text-sm last:border-b-0">
                      <dt className="shrink-0 text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 break-words text-right font-medium [overflow-wrap:anywhere]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BookingFinalFare reference={reference} status={status} />

      <BookingDispatch path={path} ready={!loading && !payments.loading} status={status} />

      <BookingChanges reference={reference} />

      <div className="panel p-4 sm:p-6">
        <h2 className="mb-1 font-semibold">Change status</h2>
        <p className="mb-4 text-sm text-muted-foreground">The API decides which moves are allowed and will explain if one is refused.</p>
        <EntityForm
          spec={statusFields}
          submitLabel="Update status"
          onSubmit={(payload) => change.mutateAsync({ path: `${path}/status`, body: { ...payload, cancellationCharge: payload.status === "cancelled" ? payload.cancellationCharge : undefined } })}
          onDone={reload}
        />
      </div>
    </div>
  );
}
