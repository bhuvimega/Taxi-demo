import type { Offer } from "../utils/offer";

/** Who is going: the driver's name and the vehicle's registration number. Used by the inbox cards and the details page. */
export default function OfferAssignment({ assignment }: { assignment: Offer["assignment"] }) {
  if (!assignment.assigned) return <p className="text-sm text-muted-foreground">Not assigned yet</p>;

  return (
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted-foreground">Driver</dt>
        <dd className="break-words font-medium [overflow-wrap:anywhere]">{assignment.driverName || "-"}</dd>
      </div>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted-foreground">Vehicle</dt>
        <dd className="break-words font-medium [overflow-wrap:anywhere]">{assignment.registration || "-"}</dd>
      </div>
    </dl>
  );
}
