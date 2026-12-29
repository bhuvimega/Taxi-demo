"use client";

import { useCancellationPolicies } from "../hooks/use-bookings";
import { policyLines } from "../utils/cancellation";

/** The API's cancellation charges for one trip type, as a short list. */
export function CancellationRules({ serviceType }: { serviceType?: string | null }) {
  const q = useCancellationPolicies();
  if (q.isPending) return <p className="mt-1 text-muted-foreground">Loading the cancellation charges...</p>;

  const lines = q.isError ? [] : policyLines(q.data, serviceType);
  if (lines.length === 0) return <p className="mt-1 text-muted-foreground">We could not load the cancellation charges. Charges may apply.</p>;

  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
      {lines.map((line) => <li key={line}>{line}</li>)}
    </ul>
  );
}
