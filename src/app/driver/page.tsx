import type { Metadata } from "next";
import DriverPortal from "@/features/driver/components/DriverPortal";

export const metadata: Metadata = {
  title: "Driver | GoCabxi",
  robots: { index: false }, // private area: keep out of Google
};

// Which of the two screens to show is only known once the saved sign-in has been read in the browser.
export const instant = false;

export default function DriverPage() {
  return <DriverPortal />;
}
