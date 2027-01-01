"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RangeForm } from "@/features/admin/components/RangeForm";
import { useDateRange } from "@/features/admin/hooks/use-date-range";
import { VendorFigures } from "./VendorFigures";

const PARTS = [
  { key: "drivers", label: "Drivers" },
  { key: "performance", label: "Performance" },
] as const;

export default function VendorReports() {
  const dates = useDateRange();
  const [part, setPart] = useState<(typeof PARTS)[number]["key"]>("drivers");

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" />

      <div role="tablist" aria-label="Report" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {PARTS.map((p) => (
          <Button key={p.key} role="tab" aria-selected={part === p.key} onClick={() => setPart(p.key)} variant={part === p.key ? "solid" : "light"} size="none" className={`h-11 rounded-xl px-5 ${part === p.key ? "" : "bg-muted text-foreground hover:bg-border"}`}>
            {p.label}
          </Button>
        ))}
      </div>

      <RangeForm {...dates} />

      <VendorFigures key={part} report={part} range={dates.range} />
    </div>
  );
}
