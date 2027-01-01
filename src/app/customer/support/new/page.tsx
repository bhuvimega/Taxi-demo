import type { Metadata } from "next";
import PageHeading from "@/features/customer/components/PageHeading";
import RaiseTicket from "@/features/support/components/RaiseTicket";

export const metadata: Metadata = { title: "Raise a ticket | GoCabxi" };

export default function Page() {
  return (
    <div className="space-y-4">
      <PageHeading title="Raise a ticket" />
      <RaiseTicket />
    </div>
  );
}
