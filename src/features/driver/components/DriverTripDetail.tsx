"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { RecordView } from "@/features/admin/components/RecordView";
import { pretty } from "@/features/admin/utils/rows";
import { askForLocation, useLocationStatus } from "../hooks/use-driver-location";
import { useDriverTrip } from "../hooks/use-driver-trips";
import DriverTripActions from "./DriverTripActions";

/** Only for the trip whose location is being shared. */
function LocationLine({ reference }: { reference: string }) {
  const v = useLocationStatus(reference);
  if (!v) return null;

  return (
    <section className="panel min-w-0 space-y-2 p-4 text-sm">
      {v.text && (
        <p role="status" className="font-semibold">
          {v.text}
        </p>
      )}
      <p className="text-muted-foreground">Location is shared only while this page is open on your screen.</p>
      {v.canAsk && (
        <Button size="none" className="h-11 w-full rounded-xl bg-muted px-5 text-foreground hover:bg-border" onClick={askForLocation}>
          Turn on location
        </Button>
      )}
    </section>
  );
}

/** One trip and the step that comes next. */
export default function DriverTripDetail({ reference, onBack }: { reference: string; onBack: () => void }) {
  const v = useDriverTrip(reference);
  const t = v.trip;
  const l = v.listed; // for what only the list sends; never for the status
  const lines = [
    ["Pickup time", t.when === "-" ? "" : t.when],
    ["Pickup", l?.pickup || t.pickup],
    ["Drop", l?.drop || t.drop],
    ["Passengers", l?.passengers || t.passengers],
    ["Vehicle", l?.vehicle || t.vehicle],
    ["Customer", l?.contactName || t.contactName],
    ["Customer mobile", l?.contactPhone || t.contactPhone],
    ["Special notes", l?.notes || t.notes],
  ].filter(([, value]) => value);

  return (
    <>
      <Button size="none" className="h-11 rounded-xl bg-muted px-4 text-foreground hover:bg-border" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden="true" /> All trips
      </Button>

      {v.error && <AdminError message={v.error} onRetry={v.reload} />}

      {v.loading ? (
        <AdminLoading />
      ) : !v.hasData ? null : (
        <>
          <section className="panel min-w-0 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="min-w-0 break-words text-base font-semibold">{t.reference || reference}</h2>
              {t.status && <Chip tone={statusTone(t.status)}>{pretty(t.status)}</Chip>}
            </div>
            <dl className="mt-3 space-y-3 text-sm">
              {lines.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="break-words font-medium [overflow-wrap:anywhere]">
                    {label === "Customer mobile" ? (
                      <a href={`tel:${value}`} className="link-body inline-flex min-h-11 items-center underline">
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <LocationLine reference={reference} />

          <DriverTripActions reference={reference} status={t.status} over={t.group === "completed"} pickupTo={l?.pickupTo || t.pickupTo} dropTo={l?.dropTo || t.dropTo} />

          {t.history.length > 0 && (
            <section className="panel min-w-0 p-4">
              <h2 className="mb-3 font-semibold">Trip history</h2>
              <ol className="space-y-3 text-sm">
                {t.history.map((event, i) => (
                  <li key={i} className="min-w-0">
                    <p className="break-words font-medium">{event.label}</p>
                    {event.at && <p className="text-xs text-muted-foreground">{event.at}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {Object.keys(t.rest).length > 0 && (
            <section className="panel min-w-0 p-4">
              <h2 className="mb-3 font-semibold">More details</h2>
              <RecordView data={t.rest} />
            </section>
          )}
        </>
      )}
    </>
  );
}
