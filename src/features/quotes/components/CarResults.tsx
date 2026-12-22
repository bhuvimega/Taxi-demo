"use client";

import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/common/Button";
import { Select } from "@/components/form";

/** One car: what it is sorted and filtered by, and its card. */
export type CarResult = { key: string; category: string; price: number | null; card: ReactNode };

const SORTS = [
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
];

/** Sort and category filter over the cars the quote already returned. Nothing is asked from the API again. */
export default function CarResults({ cars }: { cars: CarResult[] }) {
  const { control, reset } = useForm({ defaultValues: { sort: "low", category: "" } });
  const [sort, category] = useWatch({ control, name: ["sort", "category"] });

  const categories = [...new Set(cars.map((c) => c.category))];
  const direction = sort === "high" ? -1 : 1;
  // A car without a price goes last in both orders.
  const shown = cars
    .filter((c) => !category || c.category === category)
    .sort((a, b) => (a.price === null || b.price === null ? Number(a.price === null) - Number(b.price === null) : (a.price - b.price) * direction));

  return (
    <>
      <div className="panel grid gap-3 p-4 sm:grid-cols-[repeat(2,minmax(0,1fr))_auto] sm:items-end">
        <Select control={control} name="sort" label="Sort by" variant="themed" options={SORTS} />
        <Select control={control} name="category" label="Vehicle category" variant="themed" placeholder="All categories" options={categories} />
        <Button
          variant="light"
          size="none"
          className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto"
          onClick={() => reset()}
        >
          Clear
        </Button>
      </div>

      {shown.length === 0 ? (
        <div className="panel p-8 text-center" role="status">
          <p className="text-sm text-muted-foreground">No cars match these filters.</p>
        </div>
      ) : (
        <>
          <h2 className="text-lg font-bold" aria-live="polite">{shown.length} {shown.length === 1 ? "car" : "cars"} available for your trip</h2>
          <ul className="space-y-4">
            {shown.map((c) => (
              <li key={c.key}>{c.card}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
