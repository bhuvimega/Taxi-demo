import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/features/auth/components/LoginForm";
import BackButton from "@/components/layout/BackButton";

export const metadata: Metadata = {
  title: "Login | GoCabxi",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="bg-muted max-md:bg-card">
      <section className="py-12 sm:py-20 max-md:py-4">
        <div className="mx-auto w-full max-w-[560px] px-4">
          <div className="mb-4 md:hidden">
            <BackButton />
          </div>
          {/* LoginForm reads ?next= from the address, so it needs <Suspense>. */}
          <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-card max-md:bg-muted" aria-busy="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
