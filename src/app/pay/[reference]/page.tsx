import type { Metadata } from "next";
import { Suspense } from "react";
import PayLive from "@/features/payments/components/PaymentPanel";
import RequireAuth from "@/features/auth/components/RequireAuth";
import LoadingState from "@/components/common/LoadingState";
import BackButton from "@/components/layout/BackButton";

export const metadata: Metadata = { title: "Payment | GoCabxi", robots: { index: false } };

type Props = { params: Promise<{ reference: string }> };

export default function PayPage({ params }: Props) {
  return (
    <div className="bg-muted">
      <div className="mx-auto w-full max-w-[560px] px-4 py-10 sm:py-16">
        <Suspense fallback={<LoadingState height="h-64" />}>
          <Guard params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Guard({ params }: Props) {
  const { reference } = await params;
  const ref = decodeURIComponent(reference);
  return (
    <RequireAuth next={`/pay/${encodeURIComponent(ref)}`} fallback={<LoadingState height="h-64" />}>
      <div className="mb-4 md:hidden">
        <BackButton href={`/customer/live-trips/${encodeURIComponent(ref)}`} label="Back to booking" />
      </div>
      <PayLive reference={ref} />
    </RequireAuth>
  );
}
