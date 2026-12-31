"use client";

import { Button } from "@/components/common/Button";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { pretty } from "@/features/admin/utils/rows";
import { EARNING_STATUSES, useVendorEarnings } from "../hooks/use-vendor-earnings";
import RecordList from "./RecordList";

export default function VendorEarnings() {
  const v = useVendorEarnings();

  return (
    <div className="space-y-5">
      <PageHeader title="Earnings" />

      <div role="tablist" aria-label="Earning status" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {EARNING_STATUSES.map((key) => (
          <Button key={key} role="tab" aria-selected={v.status === key} onClick={() => v.setStatus(key)} variant={v.status === key ? "solid" : "light"} size="none" className={`h-11 rounded-xl px-5 ${v.status === key ? "" : "bg-muted text-foreground hover:bg-border"}`}>
            {key ? pretty(key) : "All"}
          </Button>
        ))}
      </div>

      {v.loading ? (
        <AdminLoading />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : (
        <RecordList rows={v.rows} rest={v.rest} empty="No earnings to show." />
      )}
    </div>
  );
}
