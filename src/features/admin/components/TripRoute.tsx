"use client";

import { Button } from "@/components/common/Button";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import LiveLocation from "@/features/tracking/components/LiveLocation";
import { MAX_PATH } from "@/features/tracking/utils/live";
import { errorMessage } from "@/shared/api/api-error";
import { useAdminTripRoute } from "../hooks/use-admin-pages";

const km = (value: number) => `${Math.round(value * 10) / 10} km`;

/** Where one trip's car is, loaded once when asked for. Nothing here refreshes by itself. */
export function TripRoute({ reference }: { reference: string }) {
  const q = useAdminTripRoute(reference);
  const t = q.data;

  return (
    <section className="panel min-w-0 space-y-3 p-4 text-sm sm:p-6">
      <h2 className="text-base font-semibold">Tracking</h2>
      {q.isFetching ? (
        <AdminLoading rows={2} />
      ) : q.isError ? (
        <AdminError message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : !t ? (
        <Button size="none" className="h-11 w-full rounded-xl px-5 sm:w-auto" onClick={() => void q.refetch()}>
          Show tracking
        </Button>
      ) : (
        <>
          <LiveLocation sighting={t.sighting} tripStatus={t.tripStatus} />
          <ul className="space-y-1">
            <li>{t.gpsKm === null ? "No GPS distance was recorded." : `GPS distance: ${km(t.gpsKm)}`}</li>
            {t.reportedKm !== null && <li>Distance reported by driver: {km(t.reportedKm)}</li>}
            <li>Saved points: {t.points}</li>
          </ul>
          {t.points >= MAX_PATH && <p className="font-semibold">The route may be incomplete.</p>}
        </>
      )}
    </section>
  );
}
