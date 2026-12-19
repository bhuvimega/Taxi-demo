"use client";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { useFarePreview } from "@/features/admin";
import { previewFields } from "@/features/admin/schemas/specs";

export default function Page() {
  const { result, calculate, showResult } = useFarePreview();
  return (
    <div className="space-y-5">
      <PageHeader title="Fare preview" description="Works out a fare from your pricing rules without creating a booking." />
      <div className="panel p-4 sm:p-6">
        <EntityForm
          spec={previewFields}
          submitLabel="Calculate"
          onSubmit={calculate}
          onDone={showResult}
        />
      </div>
      {result !== null && (
        <div className="panel border-brand p-4 sm:p-6">
          <h2 className="mb-3 font-semibold">Result</h2>
          <RecordView data={result} />
        </div>
      )}
    </div>
  );
}
