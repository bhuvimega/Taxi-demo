"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useEditBooking } from "../hooks/use-bookings";
import { passengerSchema } from "../schemas/passenger.schema";
import { changeError, isUnsure } from "../utils/reschedule";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { TextArea, TextInput } from "@/components/form";
import { pick, str } from "@/shared/utils/pick";

const base = passengerSchema.omit({ acceptTerms: true });
const digits = (v: string) => v.replace(/\s/g, "");

/** A saved mobile that is left as it is must not block the other fields, whatever its format. */
const schemaFor = (mobile: string) =>
  base.extend({
    passengerMobile: z.string().trim().superRefine((v, ctx) => {
      const checked = base.shape.passengerMobile.safeParse(v);
      if (digits(v) !== mobile && !checked.success) ctx.addIssue({ code: "custom", message: checked.error.issues[0].message });
    }),
  });

/** The same names BookingInfo shows these under. */
const FIELDS = {
  passengerName: ["passengerName", "passenger.name", "passenger.fullName", "customer.fullName", "customer.name"],
  passengerMobile: ["passengerMobile", "passenger.mobile", "passenger.phone", "customer.mobile", "mobile"],
  passengerEmail: ["passengerEmail", "passenger.email", "customer.email", "email"],
  specialNotes: ["specialNotes", "notes", "instructions"],
};
type Values = Record<keyof typeof FIELDS, string>;

type Props = { reference: string; data: unknown; onClose: () => void; onDone: () => void; onUnsure: () => void };

/** PATCH /bookings/{reference} with only what was changed. */
export function EditDetails({ reference, data, onClose, onDone, onUnsure }: Props) {
  const edit = useEditBooking(reference);
  const [initial] = useState(() => {
    const read = Object.fromEntries(Object.entries(FIELDS).map(([k, paths]) => [k, str(pick(data, paths)) ?? ""])) as Values;
    return { ...read, passengerMobile: digits(read.passengerMobile) };
  });
  const [schema] = useState(() => schemaFor(initial.passengerMobile));
  const { control, handleSubmit, setError } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });
  const [notice, setNotice] = useState("");
  const unsure = edit.isError && isUnsure(edit.error);

  const save = handleSubmit(async (values) => {
    setNotice("");
    values.passengerMobile = digits(values.passengerMobile);
    const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => v !== initial[k as keyof Values].trim()));
    // Only the email may be removed; notes may be cleared.
    for (const key of ["passengerName", "passengerMobile"] as const)
      if (changed[key] === "") return setError(key, { message: "This cannot be empty." });
    if (Object.keys(changed).length === 0) return setNotice("Nothing has been changed.");
    try {
      await edit.mutateAsync(changed);
      onDone();
    } catch (e) {
      if (isUnsure(e)) onUnsure();
    }
  });

  return (
    <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
      <TextInput control={control} name="passengerName" label="Passenger name" maxLength={80} />
      <TextInput control={control} name="passengerMobile" label="Passenger mobile" type="tel" placeholder="+919876543210" />
      <TextInput control={control} name="passengerEmail" label="Email" type="email" className="sm:col-span-2" />
      <TextArea control={control} name="specialNotes" label="Special instructions" rows={3} maxLength={300} showCount className="sm:col-span-2" />
      <FormError className="sm:col-span-2">{notice || (edit.isError ? changeError(edit.error) : "")}</FormError>
      {unsure && <FormError className="sm:col-span-2">The change may have been made. Refresh and check the booking before trying again.</FormError>}
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row-reverse sm:justify-start">
        {!unsure && (
          <Button type="submit" size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={edit.isPending}>
            {edit.isPending ? "Saving..." : "Save details"}
          </Button>
        )}
        <Button size="none" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-border sm:w-auto" disabled={edit.isPending} onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  );
}
