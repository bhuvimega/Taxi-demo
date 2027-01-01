"use client";

import { useState } from "react";
import { Button, buttonClass } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { digitsOnly, TextInput } from "@/components/form";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { EntityForm } from "@/features/admin/components/EntityForm";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { askForLocation } from "../hooks/use-driver-location";
import { useDriverTripActions, useStartTripForm } from "../hooks/use-driver-trips";
import { directionsUrl } from "../utils/location";
import { NEXT_STEP } from "../utils/trip";

/** POST /driver/trips/{reference}/complete: every box is optional. */
const COMPLETE_FIELDS: FieldSpec[] = [
  { name: "odometerKm", label: "Odometer at the end (km)", type: "number" },
  { name: "actualKm", label: "Distance travelled (km)", type: "number", hint: "Only if there are no odometer readings." },
  { name: "waitingMinutes", label: "Waiting minutes", type: "number" },
  { name: "toll", label: "Toll paid (Rs)", type: "number" },
  { name: "parking", label: "Parking paid (Rs)", type: "number" },
  { name: "otherExpenses", label: "Other expenses (Rs)", type: "number" },
  { name: "notes", label: "Notes", type: "textarea" },
];

/** POST /driver/trips/{reference}/exception. */
const PROBLEM_FIELDS: FieldSpec[] = [
  {
    name: "type",
    label: "What happened",
    type: "select",
    required: true,
    options: [
      { value: "breakdown", label: "Breakdown" },
      { value: "delay", label: "Delay" },
      { value: "customer_issue", label: "Customer issue" },
      { value: "accident", label: "Accident" },
      { value: "other", label: "Other" },
    ],
  },
  { name: "note", label: "Reason", type: "textarea", required: true },
];

const MUTED = "h-11 w-full rounded-xl bg-muted px-5 text-foreground hover:bg-border";

/** The customer's code is typed by the driver; nothing from the API fills it. */
function StartForm({ onSubmit, onCancel }: { onSubmit: (body: { otp: string; odometerKm: number }) => Promise<unknown>; onCancel: () => void }) {
  const f = useStartTripForm(onSubmit);

  return (
    <form onSubmit={f.submit} className="space-y-5" noValidate>
      <TextInput control={f.control} name="otp" label="Customer's 4-digit code" required inputMode="numeric" autoComplete="off" maxLength={4} sanitize={digitsOnly} />
      <TextInput control={f.control} name="odometerKm" label="Odometer reading (km)" required type="number" inputMode="decimal" step="any" />
      <FormError>{f.apiError}</FormError>
      <div className="flex flex-col gap-2">
        <Button type="submit" size="none" className="h-12 w-full rounded-xl px-6" disabled={f.busy}>
          {f.busy ? "Sending..." : "Start trip"}
        </Button>
        <Button size="none" className={MUTED} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

type Props = { reference: string; status: string; over: boolean; pickupTo: string; dropTo: string };

/** The one button for the trip's next step, directions, and reporting a problem while the trip is not over. */
export default function DriverTripActions({ reference, status, over, pickupTo, dropTo }: Props) {
  const v = useDriverTripActions(reference);
  const [dialog, setDialog] = useState<"start" | "complete" | "problem" | null>(null);
  const step = NEXT_STEP[status];
  const open = (next: "start" | "complete" | "problem") => {
    v.clear();
    setDialog(next);
  };
  const close = () => setDialog(null);
  // Directions go to the pickup until the trip starts, then to the drop. None for a status we do not know.
  const started = step?.action === "complete";
  const to = !step || over ? "" : started ? dropTo : pickupTo;
  // The trip may move on while a dialog is open; that dialog is then gone.
  const showing = dialog === "problem" ? !over : dialog !== null && step?.action === dialog;

  return (
    <div className="space-y-3">
      {v.success && (
        <p role="status" className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-text">
          {v.success}
        </p>
      )}
      {/* An open dialog shows its own refusal. */}
      {!showing && <FormError>{v.error}</FormError>}

      {step ? (
        <Button
          size="none"
          className="h-12 w-full rounded-xl px-5"
          disabled={v.busy}
          onClick={() => {
            if (step.action === "en-route") askForLocation(); // the tap on "On the way" is when permission is asked
            if (step.action === "start" || step.action === "complete") open(step.action);
            // The API requires a body for en-route and arrived (the location in it is optional); confirm has none.
            else void v.run(step.action, step.done, step.action === "confirm" ? undefined : {}).catch(() => null);
          }}
        >
          {v.busy ? "Sending..." : step.label}
        </Button>
      ) : (
        !over && <p className="text-center text-sm text-muted-foreground">There is no next step for this trip status.</p>
      )}

      {to && (
        <a href={directionsUrl(to)} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: "none", className: MUTED })}>
          {started ? "Navigate to drop" : "Navigate to pickup"}
        </a>
      )}

      {!over && (
        <Button size="none" className={MUTED} disabled={v.busy} onClick={() => open("problem")}>
          Report a problem
        </Button>
      )}

      {showing && dialog === "start" && step && (
        <AdminModal title="Start trip" onClose={close}>
          <StartForm onSubmit={(body) => v.run("start", step.done, body).then(close)} onCancel={close} />
        </AdminModal>
      )}

      {showing && dialog === "complete" && step && (
        <AdminModal title="Complete trip" onClose={close}>
          <p className="mb-5 text-sm text-muted-foreground">Complete this trip? Add anything you know first; every box is optional.</p>
          <EntityForm spec={COMPLETE_FIELDS} submitLabel="Complete trip" onSubmit={(body) => v.run("complete", step.done, body)} onDone={close} onCancel={close} />
        </AdminModal>
      )}

      {showing && dialog === "problem" && (
        <AdminModal title="Report a problem" onClose={close}>
          <EntityForm spec={PROBLEM_FIELDS} submitLabel="Send report" onSubmit={(body) => v.run("exception", "Problem reported.", body)} onDone={close} onCancel={close} />
        </AdminModal>
      )}
    </div>
  );
}
