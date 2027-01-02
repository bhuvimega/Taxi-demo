"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CarFront, House, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { Photo } from "@/features/photos/components/Photo";
import { PhotoActions } from "@/features/photos/components/PhotoActions";
import { useMyPhoto } from "@/features/photos/hooks/use-my-photo";
import { queryKeys } from "@/shared/api/query-keys";
import { GOCABXI_API } from "@/shared/endpoints";
import { useDriverHome } from "../hooks/use-driver-home";
import { useLocationSharing } from "../hooks/use-driver-location";
import type { TripGroup } from "../utils/trip";
import DriverHeader from "./DriverHeader";
import DriverTripDetail from "./DriverTripDetail";
import DriverTrips from "./DriverTrips";

/** Only tabs that exist are listed. */
const TABS: { key: "home" | "trips" | "profile"; label: string; icon: LucideIcon }[] = [
  { key: "home", label: "Home", icon: House },
  { key: "trips", label: "Trips", icon: CarFront },
  { key: "profile", label: "Profile", icon: UserRound },
];

/** The driver's photo (or initials), name and status. */
function ProfileCard({ v, photo }: { v: ReturnType<typeof useDriverHome>; photo: ReturnType<typeof useMyPhoto> }) {
  return (
    <section className="panel min-w-0 p-4">
      {v.loading ? (
        <AdminLoading rows={2} />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : (
        <div className="flex items-center gap-4">
          <Photo kind="driver" name={v.name || "the driver"} url={photo.url} reload={photo.reload} className="size-14" />
          <div className="min-w-0 space-y-1.5">
            <p className="break-words text-base font-semibold [overflow-wrap:anywhere]">{v.name || "Name not sent by the API"}</p>
            {v.status ? <Chip tone={statusTone(v.status)}>{v.statusText}</Chip> : <p className="text-sm text-muted-foreground">Status not sent by the API</p>}
          </div>
        </div>
      )}
    </section>
  );
}

/** The signed-in app: header, the chosen tab's page and the bottom tabs. */
export default function DriverHome() {
  const v = useDriverHome();
  const photo = useMyPhoto(v.profile);
  useLocationSharing(); // here, so it carries on across the tabs
  const [group, setGroup] = useState<TripGroup>("upcoming");
  // The trip on screen is kept in the URL (?trip=), so the phone's Back button returns to the list. "" = the list.
  const open = useSearchParams().get("trip") ?? "";
  const detail = open !== "";
  // A trip opened by its address belongs to the Trips tab, also after going back to the list.
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>(detail ? "trips" : "home");
  const shownTab = detail ? "trips" : tab;
  const openTrip = (reference: string) => {
    setTab("trips");
    window.history.pushState({ trip: true }, "", `?trip=${encodeURIComponent(reference)}`);
  };
  // A trip opened from the list goes back in history; one opened by its address has no list behind it.
  const closeTrip = () => (window.history.state?.trip ? window.history.back() : window.history.replaceState(null, "", "/driver"));

  return (
    <>
      <DriverHeader title={detail ? "Trip details" : (TABS.find((t) => t.key === shownTab)?.label ?? "")} />

      {/* The key starts each screen at the top. */}
      <div key={`${shownTab}-${open}`} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-muted/30 p-4">
        {shownTab !== "trips" ? <ProfileCard v={v} photo={photo} /> : detail ? <DriverTripDetail reference={open} onBack={closeTrip} /> : <DriverTrips group={group} onGroup={setGroup} onOpen={openTrip} />}
        {shownTab === "profile" && !v.loading && !v.error && (
          <section className="panel min-w-0 p-4" aria-label="Photo">
            {photo.error && <p className="mb-2 text-sm text-muted-foreground">The photo could not be loaded.</p>}
            <PhotoActions path={GOCABXI_API.myPhoto} scope="driver" invalidates={[queryKeys.driver.profile(), queryKeys.driver.photo()]} hasPhoto={photo.url !== ""} removeWarning="Remove your photo? Your vendor will stop seeing it too." />
          </section>
        )}
        {shownTab === "profile" && (
          <Button size="none" className="h-11 w-full rounded-xl px-5" onClick={v.logout}>
            <LogOut className="size-4" aria-hidden="true" /> Log out
          </Button>
        )}
      </div>

      <nav className="flex shrink-0 border-t bg-card pb-[env(safe-area-inset-bottom)]" aria-label="Driver menu">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-current={shownTab === key ? "page" : undefined}
            onClick={() => {
              setTab(key);
              if (detail) closeTrip();
            }}
            className={`focus-ring flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors ${shownTab === key ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
          >
            <Icon className="size-5" aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
