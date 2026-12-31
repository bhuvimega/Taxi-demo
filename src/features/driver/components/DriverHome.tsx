"use client";

import { useState } from "react";
import { CarFront, House, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { statusTone } from "@/features/admin/components/DataTable";
import { useDriverHome } from "../hooks/use-driver-home";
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

/** "Ravi Kumar" -> "RK": the first letters of the first and last words. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => [...w][0].toUpperCase()).join("");
}

/** The driver's initials, name and status. */
function ProfileCard({ v }: { v: ReturnType<typeof useDriverHome> }) {
  return (
    <section className="panel min-w-0 p-4">
      {v.loading ? (
        <AdminLoading rows={2} />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : (
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg font-bold text-brand-text" aria-hidden="true">
            {initials(v.name) || <UserRound className="size-6" />}
          </span>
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
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("home");
  const [group, setGroup] = useState<TripGroup>("upcoming");
  const [open, setOpen] = useState(""); // the reference of the trip on screen, "" = the list
  const detail = tab === "trips" && open !== "";

  return (
    <>
      <DriverHeader title={detail ? "Trip details" : (TABS.find((t) => t.key === tab)?.label ?? "")} />

      {/* The key starts each screen at the top. */}
      <div key={`${tab}-${open}`} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-muted/30 p-4">
        {tab !== "trips" ? <ProfileCard v={v} /> : detail ? <DriverTripDetail reference={open} onBack={() => setOpen("")} /> : <DriverTrips group={group} onGroup={setGroup} onOpen={setOpen} />}
        {tab === "profile" && (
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
            aria-current={tab === key ? "page" : undefined}
            onClick={() => {
              setTab(key);
              setOpen("");
            }}
            className={`focus-ring flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors ${tab === key ? "font-semibold text-brand-text" : "text-muted-foreground"}`}
          >
            <Icon className="size-5" aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
