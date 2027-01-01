import { Button } from "@/components/common/Button";
import { DatePicker } from "@/components/form";
import type { useDateRange } from "../hooks/use-date-range";

/** The From and To boxes with their Apply button. */
export function RangeForm({ control, rangeError, apply }: ReturnType<typeof useDateRange>) {
  return (
    <form onSubmit={apply} noValidate className="panel grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end sm:p-5">
      <DatePicker control={control} name="from" label="From" />
      <DatePicker control={control} name="to" label="To" error={rangeError || undefined} />
      <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6 sm:w-auto">
        Apply
      </Button>
    </form>
  );
}
