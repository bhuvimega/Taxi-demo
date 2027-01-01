"use client";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { ReportData } from "@/features/admin/components/ReportData";
import { adminFile, useAdminQuery } from "@/features/admin";
import { REPORTS } from "@/features/admin/utils/report";
import { pretty } from "@/features/admin/utils/rows";
import { Button } from "@/components/common/Button";
import { FileButton } from "@/components/common/FileButton";
import { DatePicker, Select } from "@/components/form";
import { withQuery } from "@/shared/api/client";
import { GOCABXI_API } from "@/shared/endpoints";
import { indiaDay } from "@/shared/utils/format-date";
import { saveFile } from "@/shared/utils/open-file";

export default function Page() {
  const [initial] = useState(() => ({ report: REPORTS[0].value, from: indiaDay(-29), to: indiaDay(), groupBy: "" }));
  const filters = useForm({ defaultValues: initial });
  const values = useWatch({ control: filters.control }) as typeof initial;
  const [asked, setAsked] = useState<typeof initial | null>(null);
  const rangeError = values.from && values.to && values.from > values.to ? "To date cannot be before From date." : "";
  const groups = REPORTS.find((r) => r.value === values.report)?.groupBy ?? [];
  const list = useAdminQuery(asked && GOCABXI_API.admin.report(asked.report), asked ? { from: asked.from, to: asked.to, groupBy: asked.groupBy } : undefined);

  const show = filters.handleSubmit((v) => {
    if (v.from && v.to && v.from > v.to) return;
    // The same report asked again is read again.
    if (JSON.stringify(v) === JSON.stringify(asked)) list.reload();
    else setAsked(v);
  });

  const download = async () => {
    const { report, from, to, groupBy } = filters.getValues();
    const path = withQuery(GOCABXI_API.admin.report(report), { from, to, groupBy, format: "csv" });
    await saveFile(() => adminFile(path), `${report}-${from}-to-${to}.csv`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" description="Bookings and revenue for a date range." />

      <form onSubmit={show} noValidate className="panel grid gap-3 p-4 sm:grid-cols-2 sm:items-start sm:p-5 lg:grid-cols-4">
        {/* Each report has its own groups, so changing the report clears the group. */}
        <Select control={filters.control} name="report" label="Report" options={REPORTS} onValueChange={() => filters.setValue("groupBy", "")} />
        <DatePicker control={filters.control} name="from" label="From" />
        <DatePicker control={filters.control} name="to" label="To" error={rangeError || undefined} />
        <Select control={filters.control} name="groupBy" label="Group by" placeholder="Default" options={groups.map((value) => ({ value, label: pretty(value) }))} />
        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-start sm:justify-end lg:col-span-4">
          <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
            Show report
          </Button>
          {!rangeError && <FileButton label="Download CSV" run={download} variant="light" className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-border sm:w-auto" />}
        </div>
      </form>

      {asked &&
        (list.loading ? (
          <AdminLoading />
        ) : list.error ? (
          <AdminError message={list.error} onRetry={list.reload} />
        ) : (
          <ReportData key={JSON.stringify(asked)} data={list.data} />
        ))}
    </div>
  );
}
