"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use, useState, type ReactNode } from "react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RecordView } from "@/features/admin/components/RecordView";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { requiredReasonFields, settlementPaidFields } from "@/features/admin/schemas/specs";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { useAdminSettlement } from "@/features/admin";
import { paidBody } from "@/features/admin/utils/settlements";
import type { Row } from "@/features/admin/utils/rows";
import { hasContent } from "@/features/vendor/utils/earnings";
import { Button } from "@/components/common/Button";
import { GOCABXI_API } from "@/shared/endpoints";
import { formatWhen } from "@/shared/utils/format-date";

type Key = "approve" | "paid" | "cancel";

// Filled buttons only; the colours match RecordActions.
const LOOKS = {
  go: "bg-brand-dark text-white hover:bg-brand-hover",
  stop: "bg-destructive text-background hover:bg-destructive/90",
};

/** POST /admin/settlements/{reference}/<key>, each offered only in the statuses listed. */
const ACTIONS: { key: Key; label: string; tone: keyof typeof LOOKS; from: string[]; spec: FieldSpec[] | null; confirm: string; done: string }[] = [
  { key: "approve", label: "Approve", tone: "go", from: ["draft"], spec: null, confirm: "Confirm approval", done: "Settlement approved." },
  { key: "paid", label: "Mark paid", tone: "go", from: ["approved"], spec: settlementPaidFields, confirm: "Confirm payment", done: "Settlement marked as paid." },
  { key: "cancel", label: "Cancel settlement", tone: "stop", from: ["draft", "approved"], spec: requiredReasonFields, confirm: "Confirm cancellation", done: "Settlement cancelled." },
];

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  const reference = decodeURIComponent(use(params).reference);
  const { data, shown, status, vendor, amount, loading, error, reload, refresh } = useAdminSettlement(reference);
  const [acting, setActing] = useState<(typeof ACTIONS)[number] | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: no actions until refreshed
  const [done, setDone] = useState("");
  const actions = ACTIONS.filter((a) => a.from.includes(status));

  const summaries: Record<Key, (body: Row) => ReactNode> = {
    approve: () => (
      <p>
        Approve settlement <strong>{reference}</strong> of <strong>{amount}</strong> to <strong>{vendor ?? "this vendor"}</strong>?
      </p>
    ),
    paid: (body) => (
      <>
        <p className="font-semibold">This records money as paid. Please check before you confirm.</p>
        <p>Settlement <strong>{reference}</strong>: <strong>{amount}</strong> to <strong>{vendor ?? "this vendor"}</strong></p>
        <p>UTR: <strong>{String(body.paymentReference)}</strong></p>
        <p>Paid on: <strong>{typeof body.paidAt === "string" ? formatWhen(body.paidAt) : "now"}</strong></p>
      </>
    ),
    cancel: (body) => (
      <>
        <p>Cancel settlement <strong>{reference}</strong> of <strong>{amount}</strong>?</p>
        <p>Reason: {String(body.reason)}</p>
      </>
    ),
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Settlement ${reference}`}
        back={
          <Link href="/admin/settlements" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All settlements
          </Link>
        }
      />

      {held && <RefreshNotice message="The change may have been made. Refresh and check the status before trying again." refresh={refresh} onRefreshed={() => setHeld(false)} />}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}

      {loading || error ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : !hasContent(data) ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No settlement details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={shown} />
          </div>

          {!held && actions.length > 0 && (
            <div className="panel p-4 sm:p-6">
              <h2 className="mb-1 font-semibold">Actions</h2>
              <p className="mb-4 text-sm text-muted-foreground">The API decides which moves are allowed and will explain if one is refused.</p>
              <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                {actions.map((a) => (
                  <Button
                    key={a.key}
                    variant="light"
                    size="none"
                    className={`h-11 rounded-xl px-5 ${LOOKS[a.tone]}`}
                    onClick={() => {
                      setDone("");
                      setActing(a);
                    }}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {acting && (
        <SettlementAction
          key={acting.key}
          title={`${acting.label}: ${reference}`}
          spec={acting.spec}
          path={GOCABXI_API.admin.settlementAction(reference, acting.key)}
          toBody={acting.key === "paid" ? paidBody : undefined}
          confirmLabel={acting.confirm}
          summary={summaries[acting.key]}
          onClose={() => setActing(null)}
          onDone={() => {
            setDone(acting.done);
            setActing(null);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => setHeld(true)}
        />
      )}
    </div>
  );
}
