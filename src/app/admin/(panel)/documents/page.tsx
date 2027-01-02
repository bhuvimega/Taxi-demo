import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/components/AdminState";
import DocumentQueue from "@/features/documents/components/DocumentQueue";

// The filters come from the address, which is only known in the browser.
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DocumentQueue />
    </Suspense>
  );
}
