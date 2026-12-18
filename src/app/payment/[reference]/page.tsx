import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { paymentConfig } from "@/config/env";
import LoadingState from "@/components/common/LoadingState";
import PaymentScreen from "@/features/payments/components/PaymentScreen";

type PageProps = { params: Promise<{ reference: string }> };

export const metadata: Metadata = {
  title: "Payment | GoCabxi",
  robots: { index: false },
};

export default function PaymentPage({ params }: PageProps) {
  return (
    <div className="bg-muted">
      <div className="mx-auto w-full max-w-[560px] px-4 py-10 sm:py-16">
        {/* params are request-time data, so they are read inside <Suspense>. */}
        <Suspense fallback={<LoadingState height="h-72" />}>
          <Payment params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Payment({ params }: PageProps) {
  // Defense in depth: the proxy already redirects these demo pages in production.
  if (!paymentConfig.demoPayments) redirect("/");
  const { reference } = await params;
  return <PaymentScreen reference={decodeURIComponent(reference)} />;
}
