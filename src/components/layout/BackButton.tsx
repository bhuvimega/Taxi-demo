"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Icon } from "@/components/icons";

const look = "icon-btn size-11 shrink-0 bg-muted md:hidden print:hidden";

/** Phones only. With `href` it goes to that page; without, one step back (home when there is no page to go back to). */
export default function BackButton({ href }: { href?: string }) {
  const router = useRouter();

  if (href)
    return (
      <Link href={href} aria-label="Back" className={look}>
        <Icon icon={ChevronLeft} size="lg" />
      </Link>
    );

  return (
    <button type="button" aria-label="Back" className={look} onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
      <Icon icon={ChevronLeft} size="lg" />
    </button>
  );
}
