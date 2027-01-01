"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { hold, useCreateTicket, useHeld, useTicketCategories } from "../hooks/use-support";
import { ticketSchema, toTicketInput, type TicketValues } from "../schemas/ticket.schema";
import { readTicket } from "../utils/read-ticket";
import { useBookings } from "@/features/bookings";
import { isUnsure } from "@/features/bookings/utils/reschedule";
import { Button, ButtonLink } from "@/components/common/Button";
import ErrorState from "@/components/common/ErrorState";
import { FormError } from "@/components/common/FormError";
import LoadingState from "@/components/common/LoadingState";
import { Select, TextArea, TextInput } from "@/components/form";
import { errorMessage } from "@/shared/api/api-error";

/** POST /support/tickets, then the new ticket opens. */
export default function RaiseTicket() {
  const router = useRouter();
  const categories = useTicketCategories();
  // The same three lists (and cache) as My Trips.
  const upcoming = useBookings("upcoming");
  const completed = useBookings("completed");
  const cancelled = useBookings("cancelled");
  const trips = [upcoming, completed, cancelled].flatMap((q) => q.data ?? []);
  const create = useCreateTicket();
  const held = useHeld("new");
  const [notice, setNotice] = useState("");
  const [raised, setRaised] = useState(false); // raised, but the answer had no number to open
  const { control, handleSubmit, reset } = useForm<TicketValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { category: "", subject: "", description: "", bookingReference: "" },
  });

  const submit = handleSubmit(async (values) => {
    setNotice("");
    try {
      const number = readTicket(await create.mutateAsync(toTicketInput(values))).number;
      reset(); // coming back to this page starts an empty form
      if (number) return router.replace(`/customer/support/${encodeURIComponent(number)}`);
      setRaised(true);
    } catch (e) {
      if (isUnsure(e)) hold("new");
      else setNotice(errorMessage(e));
    }
  });

  if (categories.isPending) return <LoadingState />;
  if (categories.isError) return <ErrorState message={errorMessage(categories.error)} onRetry={() => void categories.refetch()} />;

  return (
    <form onSubmit={submit} noValidate className="panel space-y-4 p-5 sm:p-6">
      <Select control={control} name="category" label="Category" placeholder="Choose a category" placeholderDisabled options={categories.data.map((c) => ({ value: c.key, label: c.name }))} />
      <TextInput control={control} name="subject" label="Subject" />
      <TextArea control={control} name="description" label="Description" rows={5} />
      <Select
        control={control}
        name="bookingReference"
        label="Related trip (optional)"
        placeholder="No related trip"
        options={trips.flatMap((t) => (t.reference ? [{ value: t.reference, label: [t.reference, [t.from, t.to].filter(Boolean).join(" → ")].filter(Boolean).join(" · ") }] : []))}
      />
      <FormError>{notice}</FormError>
      {held && <FormError>We could not confirm that your ticket was raised. Open the Support list and check before trying again.</FormError>}
      {raised && <p role="status" className="text-sm font-semibold">Your ticket was raised. Open the Support list to see it.</p>}
      <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
        {!held && !raised && (
          <Button type="submit" size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" loading={create.isPending} loadingText="Sending...">
            Raise ticket
          </Button>
        )}
        <ButtonLink href="/customer/support" variant="light" size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-border sm:w-auto">
          Open Support list
        </ButtonLink>
      </div>
    </form>
  );
}
