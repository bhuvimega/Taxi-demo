import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { buttonClass } from "@/components/common/Button";
import { Icon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Refund Policy | GoCabxi",
  robots: { index: false, follow: false },
};

// TODO: replace the placeholder line with the approved refund text, then remove noindex.
export default function RefundPolicyPage() {
  return (
    <div className="bg-muted">
      <nav aria-label="Breadcrumb" className="border-b bg-card">
        <ol className="mx-auto flex w-full max-w-[736px] items-center gap-2 px-4 text-sm text-muted-foreground">
          <li>
            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center rounded-sm hover:underline focus-ring">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <Icon icon={ChevronRight} size="sm" />
          </li>
          <li aria-current="page" className="font-semibold text-foreground">
            Refund Policy
          </li>
        </ol>
      </nav>

      <header className="border-b py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[736px] px-4">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Refund Policy</h1>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[736px] px-4 py-12 sm:py-16">
        <p className="text-base leading-7 text-muted-foreground">
          We are finalising this policy. For any refund question, please call us.
        </p>
        <a href={siteConfig.phone.href} className={buttonClass({ className: "mt-6 h-11 px-6" })}>
          <Icon icon={Phone} size="sm" /> Call us
        </a>

        <p className="mt-10 border-t pt-5 text-sm">
          <Link
            href="/cancellation-policy"
            className="inline-flex min-h-11 items-center rounded-sm font-semibold text-brand-text hover:underline focus-ring"
          >
            See our Cancellation Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
