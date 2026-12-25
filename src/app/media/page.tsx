import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { pressData } from "@/features/marketing/components/home/pressData";
import { Icon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Press Releases | GoCabxi",
  robots: { index: false, follow: false },
};

// TODO: add real article titles, excerpts, images and links when provided, and remove noindex once the coverage is confirmed.
export default function MediaPage() {
  return (
    <div>
      <nav aria-label="Breadcrumb" className="border-b bg-card">
        <ol className="site-container flex items-center gap-2 text-sm text-muted-foreground">
          <li>
            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center rounded-sm hover:underline focus-ring">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <Icon icon={ChevronRight} size="sm" />
          </li>
          <li aria-current="page" className="font-semibold text-foreground">
            Press Releases
          </li>
        </ol>
      </nav>

      <header className="border-b bg-accent py-14 sm:py-16">
        <div className="site-container text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Featured Press Releases</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-body">
            Find out about Bangalore&apos;s Gocabxi taxi service in featured releases. Trustworthy service, skilled drivers, and a comfortable fleet will enhance your trip experience.
          </p>
        </div>
      </header>

      <div className="site-container py-12 sm:py-16">
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {pressData.map(({ outlet, logo, url, title, summary }) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md focus-ring"
              >
                <span aria-hidden="true" className="flex h-[150px] items-center justify-center bg-accent p-6 text-center">
                  {logo ? (
                    <span className="relative block h-12 w-full">
                      <Image src={logo} alt="" fill sizes="(min-width: 640px) 360px, 100vw" className="object-contain" />
                    </span>
                  ) : (
                    <span className="text-xl font-extrabold tracking-tight">{outlet}</span>
                  )}
                </span>
                <span className="flex flex-1 flex-col p-5">
                  {title && <h2 className="line-clamp-2 text-base font-bold leading-6 text-brand-text">{title}</h2>}
                  {summary && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{summary}</p>}
                  {(title || summary) && (
                    <span className="mt-3 w-fit rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Press release</span>
                  )}
                  <span className="mt-auto flex items-center justify-between gap-4 pt-4">
                    <span className="font-bold">{outlet}</span>
                    <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-dark text-white">
                      <Icon icon={ArrowUpRight} />
                    </span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
