"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { Reschedule } from "@/features/bookings/components/Reschedule";
import { canCancel } from "@/features/bookings/utils/read-booking";
import { paymentNotice } from "@/features/bookings/utils/reschedule";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import { queryKeys } from "@/shared/api/query-keys";
import { GOCABXI_API } from "@/shared/endpoints";
import { formatWhen } from "@/shared/utils/format-date";
import { pick, str } from "@/shared/utils/pick";

/** "Reschedule" on the admin booking page, for a trip that has not started. */
export function BookingReschedule({ reference, data, status }: { reference: string; data: unknown; status: string | null }) {
  const save = useAdminSave();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");

  // Only the booking itself must load: its final fare, for one, does not exist yet and would fail.
  const refresh = async () => {
    const key = queryKeys.admin.resource(`admin/bookings/${encodeURIComponent(reference)}`); // the booking page's own query
    await client.invalidateQueries({ queryKey: key, exact: true }, { throwOnError: true });
    void client.invalidateQueries({ queryKey: queryKeys.admin.all });
  };
  const changeable = canCancel(status);
  if (!changeable && !held && !done) return null;
  const close = () => {
    if (!busy) setOpen(false);
  };

  return (
    <section className="panel min-w-0 space-y-3 p-4 sm:p-6">
      <h2 className="font-semibold">Reschedule</h2>
      {held && <RefreshNotice message="The change may have been made. Refresh and check the booking before trying again." refresh={refresh} onRefreshed={() => setHeld(false)} />}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">{done}</p>
      )}
      {changeable && !held && (
        <Button
          size="none"
          className="h-11 w-full rounded-xl px-5 sm:w-auto"
          onClick={() => {
            setDone("");
            setOpen(true);
          }}
        >
          Reschedule
        </Button>
      )}

      {open && (
        <AdminModal title={`Reschedule: ${reference}`} onClose={close}>
          <Reschedule
            reference={reference}
            staff
            roundTrip={str(pick(data, ["serviceType", "service.type", "tripType"]))?.replace("-", "_") === "round_trip"}
            pickupAt={str(pick(data, ["pickupAt", "pickup.at", "pickupTime", "startAt"]))}
            send={(body) => save.mutateAsync({ method: "POST", path: GOCABXI_API.admin.reschedule(reference), body })}
            onBusy={setBusy}
            onClose={close}
            onDone={(answer, body) => {
              setDone(`Pickup time changed to ${formatWhen(body.pickupAt)}. ${body.keepFare ? "" : paymentNotice(answer)}`.trim());
              setOpen(false);
            }}
            onRefused={() => void refresh().catch(() => null)}
            onUnsure={() => setHeld(true)}
          />
        </AdminModal>
      )}
    </section>
  );
}
