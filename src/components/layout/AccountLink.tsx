"use client";

import Link from "next/link";
import { useSession } from "@/shared/auth";

type AccountLinkProps = { className?: string; onClick?: () => void; current?: boolean };

/** "Login" when logged out, "My Account" when logged in. Renders nothing for the first paint (no flicker). */
export default function AccountLink({ className = "link-body whitespace-nowrap text-sm font-medium", onClick, current }: AccountLinkProps) {
  const session = useSession(); // undefined = checking
  if (session === undefined) return null;

  const page = current ? "page" : undefined;
  return session ? (
    <Link href="/customer" onClick={onClick} aria-current={page} className={className}>My Account</Link>
  ) : (
    <Link href="/login" onClick={onClick} aria-current={page} className={className}>Login</Link>
  );
}
