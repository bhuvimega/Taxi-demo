"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Icon } from "@/components/icons";

const look = "icon-btn shrink-0 md:hidden print:hidden";

/**
 * Phones only. With `href` it goes to that page; without, one step back (home when there is no page to go back to).
 * `label` shows text beside the arrow (a white pill, for grey pages).
 */
export default function BackButton({ href, label }: { href?: string; label?: string }) {
  const router = useRouter();
  const className = label ? `${look} h-11 w-fit gap-1 bg-card pl-2 pr-4 text-sm font-semibold` : `${look} size-11 bg-muted`;
  const content = (
    <>
      <Icon icon={ChevronLeft} size="lg" />
      {label}
    </>
  );

  if (href)
    return (
      <Link href={href} aria-label={label ?? "Back"} className={className}>
        {content}
      </Link>
    );

  return (
    <button type="button" aria-label={label ?? "Back"} className={className} onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
      {content}
    </button>
  );
}
