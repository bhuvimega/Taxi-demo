"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { indiaDay } from "@/shared/utils/format-date";

export type DateRange = { from: string; to: string };

/** From and to, whole days in India, the last 30 days at first. A change counts when Apply is pressed. */
export function useDateRange() {
  const [initial] = useState(() => ({ from: indiaDay(-29), to: indiaDay() }));
  const filters = useForm({ defaultValues: initial });
  const [from, to] = useWatch({ control: filters.control, name: ["from", "to"] });
  const [range, setRange] = useState(initial);
  const rangeError = from && to && from > to ? "To date cannot be before From date." : "";

  return {
    control: filters.control,
    range,
    rangeError,
    apply: filters.handleSubmit((v) => {
      if (!(v.from && v.to && v.from > v.to)) setRange(v);
    }),
  };
}
