"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { use, useState } from "react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { DataTable } from "@/features/admin/components/DataTable";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { RecordView } from "@/features/admin/components/RecordView";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminCoupon } from "@/features/admin";
import { hasContent } from "@/features/vendor/utils/earnings";
import { Button } from "@/components/common/Button";
import { GOCABXI_API } from "@/shared/endpoints";

type Key = "pause" | "activate" | "delete";

// Filled buttons only; the colours match RecordActions.
const LOOKS = {
  go: "bg-brand-dark text-white hover:bg-brand-hover",
  neutral: "bg-muted text-foreground hover:bg-muted/70",
  stop: "bg-destructive text-background hover:bg-destructive/90",
};

/** Each is offered unless the status says it does not apply; an unknown status offers all three and the API decides. */
const ACTIONS: { key: Key; label: string; tone: keyof typeof LOOKS; not: string[]; confirm: string; question: string; done: string }[] = [
  { key: "pause", label: "Pause", tone: "neutral", not: ["paused", "archived"], confirm: "Confirm pause", question: "Pause this coupon? Customers cannot use it while it is paused.", done: "Coupon paused." },
  { key: "activate", label: "Activate", tone: "go", not: ["active", "archived"], confirm: "Confirm activation", question: "Activate this coupon? Customers can use it again.", done: "Coupon activated." },
  { key: "delete", label: "Delete", tone: "stop", not: [], confirm: "Confirm delete", question: "Delete this coupon? This cannot be undone here.", done: "Coupon deleted." },
];

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent(use(params).id);
  const router = useRouter();
  const { data, shown, title, status, row, fields, update, redemptions, loading, error, reload, refresh } = useAdminCoupon(id);
  const [editing, setEditing] = useState(false);
  const [acting, setActing] = useState<(typeof ACTIONS)[number] | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: no actions until refreshed
  const [done, setDone] = useState("");
  const loaded = !loading && !error && hasContent(data);
  const actions = ACTIONS.filter((a) => !a.not.includes(status));

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        back={
          <Link href="/admin/coupons" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All coupons
          </Link>
        }
        actions={
          loaded &&
          !held && (
            <Button
              size="none"
              className="h-11 rounded-xl px-5"
              onClick={() => {
                setDone("");
                setEditing(true);
              }}
            >
              Edit
            </Button>
          )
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
          No coupon details
        </p>
      ) : (
        <>
          <div className="panel min-w-0 p-4 sm:p-6">
            <RecordView data={shown} />
          </div>

          <section className="panel min-w-0 p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Redemptions</h2>
            {redemptions.loading ? (
              <AdminLoading rows={2} />
            ) : redemptions.error ? (
              <AdminError message={redemptions.error} onRetry={redemptions.reload} />
            ) : redemptions.unread ? (
              redemptions.records.length > 0 ? (
                <div className="divide-y">
                  {redemptions.records.map((record, i) => (
                    <div key={i} className="py-3 first:pt-0 last:pb-0">
                      <RecordView data={record} />
                    </div>
                  ))}
                </div>
              ) : (
                <AdminError message="The redemptions could not be read." onRetry={redemptions.reload} />
              )
            ) : (
              <DataTable rows={redemptions.rows} preferred={["booking", "customer", "discounted", "usedAt", "status"]} empty="Not used yet." />
            )}
          </section>

          {!held && (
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

      {editing && (
        <AdminModal title={`Edit: ${title}`} onClose={() => setEditing(false)}>
          {/* 44px tick boxes in the multi-selects. */}
          <div className="[&_fieldset_label]:min-h-11">
            <EntityForm
              spec={fields}
              row={row}
              submitLabel="Save changes"
              onSubmit={update}
              onDone={() => {
                setDone("Saved.");
                setEditing(false);
              }}
              onCancel={() => setEditing(false)}
            />
          </div>
        </AdminModal>
      )}

      {acting && (
        <SettlementAction
          key={acting.key}
          title={`${acting.label}: ${title}`}
          spec={null}
          method={acting.key === "delete" ? "DELETE" : "POST"}
          path={acting.key === "delete" ? GOCABXI_API.admin.coupon(id) : GOCABXI_API.admin.couponAction(id, acting.key)}
          confirmLabel={acting.confirm}
          summary={() => <p>{acting.question}</p>}
          onClose={() => setActing(null)}
          onDone={() => {
            if (acting.key === "delete") return router.replace("/admin/coupons");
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
