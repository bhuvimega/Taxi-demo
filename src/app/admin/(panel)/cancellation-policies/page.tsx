"use client";
import { ResourcePage } from "@/features/admin/components/ResourcePage";
import { cancellationFields } from "@/features/admin/schemas/specs";
import { policyBody, policyRow } from "@/features/admin/utils/policy";

export default function Page() {
  return (
    <ResourcePage
      title="Cancellation policies"
      path="admin/cancellation-policies"
      spec={cancellationFields}
      preferred={["name", "appliesTo", "rules", "noShowChargePercent", "isActive", "startsAt", "endsAt"]}
      note="What customers are charged for cancelling. Changes apply to real bookings."
      toRow={policyRow}
      toBody={policyBody}
    />
  );
}
