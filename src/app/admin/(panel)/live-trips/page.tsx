"use client";

import { useAdminLiveTrips } from "@/features/admin";
import LiveTripsBoard from "@/features/tracking/components/LiveTripsBoard";

export default function Page() {
  return <LiveTripsBoard query={useAdminLiveTrips()} admin />;
}
