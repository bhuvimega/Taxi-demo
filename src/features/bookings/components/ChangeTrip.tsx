"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRescheduleBooking } from "../hooks/use-bookings";
import { canCancel, formatWhen, type LiveBooking } from "../utils/read-booking";
import { paymentNotice } from "../utils/reschedule";
import { EditDetails } from "./EditDetails";
import { Reschedule } from "./Reschedule";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { Button } from "@/components/common/Button";
import { queryKeys } from "@/shared/api/query-keys";
import { pick, str } from "@/shared/utils/pick";

/** "Edit details" and "Change pickup time" on a trip that has not started. Sits in TripDetail's button row. */
export function ChangeTrip({ reference, booking }: { reference: string; booking: LiveBooking }) {
  const client = useQueryClient();
  const reschedule = useRescheduleBooking(reference);
  const [open, setOpen] = useState<"edit" | "time" | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");

  // Only the booking itself must load: its invoice, for one, does not exist yet and would always fail.
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: queryKeys.bookings.detail(reference), exact: true }, { throwOnError: true });
    void client.invalidateQueries({ queryKey: queryKeys.bookings.changes(reference) });
  };
  // Same rule as cancelling: only before the trip starts.
  const changeable = canCancel(booking.status);
  const roundTrip = str(pick(booking.raw, ["serviceType", "service.type", "tripType"]))?.replace("-", "_") === "round_trip";

  const toggle = (next: "edit" | "time") => {
    setDone("");
    setOpen(next);
  };

  return (
    <>
      {changeable && !held && open === null && (
        <>
          <Button variant="light" className="h-11 bg-muted text-foreground hover:bg-border max-md:flex-1" onClick={() => toggle("edit")}>Edit details</Button>
          <Button variant="light" className="h-11 bg-muted text-foreground hover:bg-border max-md:flex-1" onClick={() => toggle("time")}>Change pickup time</Button>
        </>
      )}

      {done && (
        <p role="status" className="w-full rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">{done}</p>
      )}
      {held && (
        <div className="w-full">
          <RefreshNotice message="The change may have been made. Refresh and check the booking before trying again." refresh={refresh} onRefreshed={() => setHeld(false)} />
        </div>
      )}

      {open !== null && (changeable || held) && (
        <div className="w-full min-w-0 rounded-xl bg-muted/50 p-4">
          <p className="mb-3 text-sm font-semibold">{open === "edit" ? "Edit details" : "Change pickup time"}</p>
          {open === "edit" ? (
            <EditDetails
              reference={reference}
              data={booking.raw}
              onClose={() => setOpen(null)}
              onDone={() => {
                setDone("Your details were saved.");
                setOpen(null);
              }}
              onUnsure={() => setHeld(true)}
            />
          ) : (
            <Reschedule
              reference={reference}
              roundTrip={roundTrip}
              pickupAt={booking.pickupAt}
              send={reschedule.mutateAsync}
              onClose={() => setOpen(null)}
              onDone={(answer, body) => {
                setDone(`Pickup time changed to ${formatWhen(body.pickupAt)}. ${paymentNotice(answer)}`.trim());
                setOpen(null);
              }}
              onRefused={() => void refresh().catch(() => null)}
              onUnsure={() => setHeld(true)}
            />
          )}
        </div>
      )}
    </>
  );
}
