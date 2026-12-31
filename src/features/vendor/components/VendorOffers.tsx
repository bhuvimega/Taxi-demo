"use client";

import Link from "next/link";
import { Button } from "@/components/common/Button";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { rowActionClass } from "@/features/admin/components/DataTable";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { RecordView } from "@/features/admin/components/RecordView";
import { useVendorOffers, type OfferTab } from "../hooks/use-vendor-offers";
import OfferAssignment from "./OfferAssignment";
import OfferSummary from "./OfferSummary";

const TABS: { key: OfferTab; label: string; empty: string }[] = [
  { key: "new", label: "New offers", empty: "No new offers." },
  { key: "accepted", label: "Accepted", empty: "No accepted offers." },
  { key: "rejected", label: "Rejected", empty: "No rejected offers." },
  { key: "expired", label: "Expired", empty: "No expired offers." },
];

export default function VendorOffers() {
  const v = useVendorOffers();

  return (
    <div className="space-y-5">
      <PageHeader title="Offers" />

      <div role="tablist" aria-label="Offer status" className="grid grid-cols-2 gap-2 sm:flex">
        {TABS.map(({ key, label }) => (
          <Button key={key} role="tab" aria-selected={v.tab === key} onClick={() => v.setTab(key)} variant={v.tab === key ? "solid" : "light"} size="none" className={`h-11 rounded-xl px-5 ${v.tab === key ? "" : "bg-muted text-foreground hover:bg-border"}`}>
            {label}
          </Button>
        ))}
      </div>

      {v.loading ? (
        <AdminLoading />
      ) : v.error ? (
        <AdminError message={v.error} onRetry={v.reload} />
      ) : v.offers.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {TABS.find((t) => t.key === v.tab)?.empty}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {v.offers.map((offer, i) => (
            <li key={offer.id || i} className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex-1">
                <OfferSummary offer={offer} now={v.now} />
                {offer.status === "accepted" && !offer.assignment.assigned && !offer.started && (
                  <p className="mt-3 rounded-xl bg-highlight px-3 py-2 text-sm font-semibold text-on-brand">Assign a driver and vehicle.</p>
                )}
                {(offer.status === "accepted" || offer.assignment.assigned) && (
                  <div className="mt-3 border-t pt-3">
                    <OfferAssignment assignment={offer.assignment} />
                  </div>
                )}
                {/* An answer in a shape we do not know is still shown. */}
                {offer.lines.length === 0 && (
                  <div className="mt-3">
                    <RecordView data={offer.rest} />
                  </div>
                )}
              </div>
              {offer.id && (
                <div className="mt-4 flex border-t pt-3">
                  <Link className={`${rowActionClass} flex-1`} href={`/vendor/offers/${encodeURIComponent(offer.id)}`}>
                    Open
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
