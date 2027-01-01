"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useReschedulePreview } from "../hooks/use-bookings";
import { isPast, ist, rescheduleSchema, type RescheduleBody, type RescheduleTimes, type RescheduleValues } from "../schemas/reschedule.schema";
import { changeError, isUnsure, readPreview } from "../utils/reschedule";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { Checkbox, DatePicker, TextArea } from "@/components/form";
import { formatWhen } from "@/shared/utils/format-date";

type Props = {
  reference: string;
  /** Admin form: a reason is required and the booked fare can be kept. */
  staff?: boolean;
  /** Only a round trip has a return time. */
  roundTrip: boolean;
  pickupAt: string | null;
  send: (body: RescheduleBody) => Promise<unknown>;
  onBusy?: (busy: boolean) => void;
  onClose: () => void;
  onDone: (answer: unknown, body: RescheduleBody) => void;
  /** The API refused: the booking may have changed. */
  onRefused: () => void;
  /** No answer or a server error: the change may have been made. */
  onUnsure: () => void;
};

const MAIN = "h-11 w-full rounded-xl px-6 sm:w-auto";
const OTHER = "h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-border sm:w-auto";
const ROW = "flex flex-col gap-2 pt-2 sm:flex-row-reverse sm:justify-start";

/** Pick a new time, see what the API says it would do, then confirm. */
export function Reschedule({ reference, staff = false, roundTrip, pickupAt, send, onBusy, onClose, onDone, onRefused, onUnsure }: Props) {
  const { control, handleSubmit } = useForm<RescheduleValues>({
    resolver: zodResolver(rescheduleSchema(staff)),
    defaultValues: { pickupAt: "", returnAt: "", reason: "", keepFare: false },
  });
  const picked = useWatch({ control, name: "pickupAt" });
  const [body, setBody] = useState<RescheduleBody | null>(null); // chosen and being checked
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ message: string; unsure: boolean } | null>(null);

  const times: RescheduleTimes | null = body ? { pickupAt: body.pickupAt, ...(body.returnAt ? { returnAt: body.returnAt } : {}) } : null;
  const preview = useReschedulePreview(reference, times, staff);
  const result = readPreview(preview.data);
  // With the booked fare kept, the preview's new price does not apply.
  const prices = body?.keepFare ? [] : result.prices;

  const check = handleSubmit((v) => {
    setBody({
      pickupAt: ist(v.pickupAt),
      ...(roundTrip && v.returnAt ? { returnAt: ist(v.returnAt) } : {}),
      ...(staff ? { reason: v.reason.trim(), keepFare: v.keepFare } : {}),
    });
  });

  const back = () => {
    setBody(null);
    setConfirming(false);
    setFailure(null);
  };

  async function confirm() {
    if (!body) return;
    // The time was in the future when picked; it may not be any more.
    if (isPast(body.pickupAt)) return setFailure({ message: "That time has already passed", unsure: false });
    setFailure(null);
    setBusy(true);
    onBusy?.(true);
    try {
      onDone(await send(body), body);
    } catch (e) {
      const unsure = isUnsure(e);
      setFailure({ message: changeError(e), unsure });
      if (unsure) onUnsure();
      else onRefused();
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }

  const priceList = (
    <>
      {[...prices, ...result.limits].length > 0 && (
        <dl>
          {[...prices, ...result.limits].map(({ label, value }) => (
            <div key={label} className="flex items-start justify-between gap-4 border-b py-2 last:border-b-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {body?.keepFare && <p>You chose to keep the booked fare, so the price will not change.</p>}
      {!body?.keepFare && result.messages.map((m) => <p key={m}>{m}</p>)}
    </>
  );

  return (
    <div className="space-y-3 text-sm">
      {/* The form stays filled in behind the next steps, so "Back" returns to it. */}
      <form onSubmit={check} noValidate className={body ? "hidden" : "grid gap-4 sm:grid-cols-2"}>
        <p className="sm:col-span-2">Current pickup: <strong>{formatWhen(pickupAt)}</strong></p>
        <DatePicker control={control} name="pickupAt" label="New pickup date & time" mode="datetime" variant="themed" disablePast required />
        {roundTrip && (
          <DatePicker control={control} name="returnAt" label="New return date & time" mode="datetime" variant="themed" min={picked || undefined} disablePast hint="Empty = moves as much as the pickup." />
        )}
        {staff && (
          <>
            <TextArea control={control} name="reason" label="Reason" rows={2} maxLength={200} required className="sm:col-span-2" />
            <Checkbox control={control} name="keepFare" label="Keep the booked fare" hint="Instead of pricing the new time." className="sm:col-span-2" />
          </>
        )}
        <div className={`${ROW} sm:col-span-2`}>
          <Button type="submit" size="none" className={MAIN}>Check new time</Button>
          <Button size="none" className={OTHER} onClick={onClose}>Close</Button>
        </div>
      </form>

      {body && !confirming && (
        <div className="space-y-2 break-words [overflow-wrap:anywhere]">
          <p>New pickup: <strong>{formatWhen(body.pickupAt)}</strong></p>
          {body.returnAt && <p>New return: <strong>{formatWhen(body.returnAt)}</strong></p>}
          {preview.isFetching ? (
            <p className="text-muted-foreground">Checking the new time...</p>
          ) : preview.isError ? (
            <FormError>{changeError(preview.error)}</FormError>
          ) : (
            <>
              {priceList}
              {result.blocked && <FormError>This booking cannot be moved to that time.</FormError>}
              {!result.blocked && !body.keepFare && prices.length === 0 && result.messages.length === 0 && <p className="text-muted-foreground">No price change was mentioned.</p>}
            </>
          )}
          <div className={ROW}>
            {!preview.isFetching && !preview.isError && !result.blocked && (
              <Button size="none" className={MAIN} onClick={() => setConfirming(true)}>Continue</Button>
            )}
            {!preview.isFetching && preview.isError && (
              <Button size="none" className={MAIN} onClick={() => void preview.refetch()}>Try again</Button>
            )}
            <Button size="none" className={OTHER} onClick={back}>Back</Button>
          </div>
        </div>
      )}

      {body && confirming && (
        <div className="space-y-2 break-words [overflow-wrap:anywhere]">
          <p className="font-semibold">Change the pickup time to {formatWhen(body.pickupAt)}?</p>
          {body.returnAt && <p>Return: <strong>{formatWhen(body.returnAt)}</strong></p>}
          {body.reason && <p>Reason: {body.reason}</p>}
          {priceList}
          <FormError>{failure?.message ?? ""}</FormError>
          {failure?.unsure && <FormError>The change may have been made. Refresh and check the booking before trying again.</FormError>}
          <div className={ROW}>
            {!failure && (
              <Button size="none" className={MAIN} disabled={busy} onClick={confirm}>{busy ? "Saving..." : "Yes, change time"}</Button>
            )}
            <Button size="none" className={OTHER} disabled={busy} onClick={failure?.unsure ? onClose : back}>{failure?.unsure ? "Close" : "Back"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
