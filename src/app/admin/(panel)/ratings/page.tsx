"use client";
import { useState } from "react";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { DataTable, rowActionClass } from "@/features/admin/components/DataTable";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminRatings } from "@/features/admin";
import type { FieldSpec } from "@/features/admin/schemas/form";
import type { Row } from "@/features/admin/utils/rows";
import { Button } from "@/components/common/Button";
import { DatePicker, Select } from "@/components/form";
import { GOCABXI_API } from "@/shared/endpoints";

const REASON: FieldSpec[] = [{ name: "reason", label: "Reason", type: "textarea", required: true }];
const MAX_STARS = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));
const HIDDEN = [{ value: "true", label: "Hidden only" }, { value: "false", label: "Visible only" }];

export default function Page() {
  const { rows, unread, loading, error, reload, vendors, drivers, rangeError, filterKey, control, search, refresh } = useAdminRatings();
  const [acting, setActing] = useState<{ key: "hide" | "restore"; row: Row } | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");

  const act = (key: "hide" | "restore", row: Row) => {
    setDone("");
    setActing({ key, row });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Ratings" description="What customers say about their trips. A hidden rating can be restored." />

      <form onSubmit={search} noValidate className="panel grid gap-3 p-4 sm:grid-cols-2 sm:items-end sm:p-5 lg:grid-cols-3">
        <Select control={control} name="maxStars" label="Max stars" placeholder="All" options={MAX_STARS} />
        <Select control={control} name="hidden" label="Hidden" placeholder="All" options={HIDDEN} />
        <Select control={control} name="vendorId" label="Vendor" placeholder="All" options={vendors} />
        <Select control={control} name="driverId" label="Driver" placeholder="All" options={drivers} />
        <DatePicker control={control} name="from" label="From" />
        <DatePicker control={control} name="to" label="To" error={rangeError || undefined} />
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:col-span-2 lg:col-span-3 lg:w-auto lg:justify-self-end">
          Search
        </Button>
      </form>

      {held && <RefreshNotice message="The change may have been made. Refresh the list and check before trying again." label="Refresh list" refresh={refresh} onRefreshed={() => setHeld(false)} />}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}

      <div className="xl:overflow-hidden xl:rounded-2xl xl:border xl:bg-card">
        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={reload} />
        ) : unread ? (
          <AdminError message="The list could not be read." onRetry={reload} />
        ) : (
          <DataTable
            key={filterKey}
            rows={rows}
            preferred={["reference", "stars", "driver", "vendor", "comment", "tags", "ratedAt", "visibility"]}
            max={8}
            wrap={["driver", "vendor", "comment", "tags"]}
            empty="No ratings found."
            actions={(row) =>
              held || !row.id ? null : (
                <div className="flex gap-2 [&>*]:flex-1">
                  {row.visibility !== "Hidden" && (
                    <button className={rowActionClass} onClick={() => act("hide", row)}>
                      Hide
                    </button>
                  )}
                  {row.visibility !== "Visible" && (
                    <button className={rowActionClass} onClick={() => act("restore", row)}>
                      Restore
                    </button>
                  )}
                </div>
              )
            }
          />
        )}
      </div>

      {acting && (
        <SettlementAction
          title={`${acting.key === "hide" ? "Hide" : "Restore"} rating${acting.row.reference ? `: ${acting.row.reference}` : ""}`}
          spec={acting.key === "hide" ? REASON : null}
          path={GOCABXI_API.admin.ratingAction(String(acting.row.id), acting.key)}
          summary={(body) =>
            acting.key === "hide" ? (
              <>
                <p>Hide this rating?</p>
                <p className="whitespace-pre-wrap font-semibold">{String(body.reason)}</p>
              </>
            ) : (
              <p>Restore this rating?</p>
            )
          }
          confirmLabel={acting.key === "hide" ? "Confirm hide" : "Confirm restore"}
          onClose={() => setActing(null)}
          onDone={() => {
            setDone(acting.key === "hide" ? "Rating hidden." : "Rating restored.");
            setActing(null);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => {
            setHeld(true);
            setActing(null);
          }}
        />
      )}
    </div>
  );
}
