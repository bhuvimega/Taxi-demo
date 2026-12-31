import VendorDashboard from "@/features/vendor/components/VendorDashboard";

// The layout shows this page only after the saved sign-in has been read in the browser, so there is
// nothing to check for an instant navigation.
export const instant = false;

export default function VendorPage() {
  return <VendorDashboard />;
}
