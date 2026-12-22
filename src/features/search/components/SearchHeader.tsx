import Link from "next/link";
import Breadcrumb from "@/components/common/Breadcrumb";
import BackButton from "@/components/layout/BackButton";
import { siteConfig } from "@/config/site";
import { formatDate, formatTime } from "@/shared/utils/format-date";
import { type SearchQuery } from "@/features/search/utils/search";

export default function SearchHeader({ query }: { query: SearchQuery }) {
  const details = [
    { label: "Trip Type", value: query.tripLabel },
    { label: "Pick up", value: formatDate(query.pickupDate) },
    { label: "Time", value: formatTime(query.pickupTime) },
    ...(query.returnDate ? [{ label: "Return", value: formatDate(query.returnDate) }] : []),
  ];

  return (
    <div className="border-b bg-brand-light">
      <div className="site-container flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between max-md:gap-3 max-md:py-3">
        {/* Phones: a back button beside the full title, in place of the breadcrumb. */}
        <div className="min-w-0 max-md:flex max-md:items-center max-md:gap-3">
          <BackButton />
          <div className="min-w-0">
            <div className="max-md:hidden">
              <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Select Car" }]} />
            </div>
            <h1 className="mt-1 truncate text-lg font-bold sm:text-xl max-md:mt-0 max-md:whitespace-normal max-md:break-words">{query.title}</h1>
          </div>
        </div>

        <dl className="flex flex-wrap gap-x-8 gap-y-3 max-md:gap-x-5 max-md:gap-y-2">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <Link
          href={siteConfig.routes.booking}
          className="inline-flex w-fit items-center rounded-full bg-card px-5 py-2 text-sm font-medium text-brand-text underline underline-offset-2 focus-ring max-md:min-h-11 max-md:active:scale-[0.97]"
        >
          Modify Booking
        </Link>
      </div>
    </div>
  );
}
