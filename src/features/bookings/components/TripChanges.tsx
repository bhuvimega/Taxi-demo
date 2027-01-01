"use client";

import { useChanges } from "../hooks/use-bookings";
import { ChangeList } from "./ChangeList";

/** The trip's history of changes. Nothing is shown unless the API sends some. */
export function TripChanges({ reference }: { reference: string }) {
  const { data } = useChanges(reference);
  if (!data || data.length === 0) return null;

  return (
    <section className="panel min-w-0 p-4 sm:p-6 max-md:shadow-sm">
      <h2 className="mb-1 font-semibold">Changes</h2>
      <ChangeList changes={data} />
    </section>
  );
}
