"use client";

import { getCreditNoteHtml, getInvoiceHtml } from "../api/bookings.service";
import { useInvoice } from "../hooks/use-bookings";
import { FileButton } from "@/components/common/FileButton";
import { openPage } from "@/shared/utils/open-file";

const LOOK = "h-11 rounded-full bg-muted px-5 text-foreground hover:bg-border";

/** "View invoice" and the credit notes, shown only when the API has an invoice for this booking. */
export function TripInvoice({ reference }: { reference: string }) {
  const { data } = useInvoice(reference, true);
  if (!data?.exists) return null;

  return (
    <section className="panel p-5 max-md:shadow-sm">
      <h2 className="font-bold">Invoice</h2>
      <div className="mt-3 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start">
        <FileButton label="View invoice" variant="light" className={LOOK} run={() => openPage(() => getInvoiceHtml(reference))} />
        {data.creditNotes.map((number) => (
          <FileButton
            key={number}
            label={`Credit note ${number}`}
            variant="light"
            className={LOOK}
            run={() => openPage(() => getCreditNoteHtml(reference, number))}
          />
        ))}
      </div>
    </section>
  );
}
