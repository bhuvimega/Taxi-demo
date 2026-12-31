import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/components/AdminState";
import VendorEarnings from "@/features/vendor/components/VendorEarnings";

// The layout shows this page only after the saved sign-in has been read in the browser, so there is
// nothing to check for an instant navigation.
export const instant = false;

export default function Page() {
  // The chosen status is in the URL, which is read inside <Suspense>.
  return (
    <Suspense fallback={<AdminLoading />}>
      <VendorEarnings />
    </Suspense>
  );
}
