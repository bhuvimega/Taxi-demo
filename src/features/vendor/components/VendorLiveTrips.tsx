"use client";

import LiveTripsBoard from "@/features/tracking/components/LiveTripsBoard";
import { useVendorLiveTrips } from "../hooks/use-vendor-live";

export default function VendorLiveTrips() {
  return <LiveTripsBoard query={useVendorLiveTrips()} />;
}
