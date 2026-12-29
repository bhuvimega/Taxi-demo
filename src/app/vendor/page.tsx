import VendorProfile from "@/features/vendor/components/VendorProfile";

// The layout shows this page only after the saved sign-in has been read in the browser, so there is
// nothing to check for an instant navigation.
export const instant = false;

export default function VendorPage() {
  return <VendorProfile />;
}
