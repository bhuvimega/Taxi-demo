"use client";

import { CalendarDays, Clock3 } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { useId, useRef, useState, type InputHTMLAttributes } from "react";
import { useController, type FieldValues } from "react-hook-form";
import { toLocalISO } from "@/shared/utils/format-date";
import { DatePickerPopup, formatPicked } from "./DatePickerPopup";
import { FormField, describedBy } from "./FormField";
import type { ControlProps } from "./types";

type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "value" | "defaultValue" | "onChange" | "type" | "id" | "min">;

const INPUT_TYPE = { date: "date", time: "time", datetime: "datetime-local" } as const;

export type DatePickerProps<T extends FieldValues> = ControlProps<T> &
  NativeInput & {
    /** date = "2026-10-20", time = "18:35", datetime = "2026-10-20T18:35" (the value is that string). */
    mode?: keyof typeof INPUT_TYPE;
    /** Earliest value, in the same format as the value. */
    min?: string;
    /** No past dates: the earliest value becomes "now" (set in the browser, so server and browser HTML match). */
    disablePast?: boolean;
    /** native = the browser picker (default). themed = our green calendar (or hour / minute) popup from md up (phones keep the native picker). */
    variant?: "native" | "themed";
  };

/** The browser's own date / time / date-time picker, tied to a react-hook-form field. */
export function DatePicker<T extends FieldValues>({
  control,
  name,
  label,
  hideLabel,
  required,
  hint,
  icon,
  iconClassName,
  error,
  className,
  onValueChange,
  mode = "date",
  min,
  disablePast,
  variant = "native",
  ...input
}: DatePickerProps<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const themed = variant === "themed";
  const { field, fieldState } = useController({ control, name });
  const message = error || fieldState.error?.message;

  // A callback ref: the "now" minimum is only known in the browser.
  const setRef = (el: HTMLInputElement | null) => {
    field.ref(el);
    if (!el) return;
    const earliest = disablePast && mode !== "time" ? toLocalISO(new Date(), mode === "datetime") : "";
    el.min = min || earliest;
  };

  return (
    <FormField
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={message}
      icon={icon ?? (mode === "time" ? Clock3 : CalendarDays)}
      iconClassName={iconClassName}
      className={className}
      // The input is hidden from md up, so its label would do nothing: a label click focuses the visible trigger.
      onLabelClick={themed ? () => trigger.current?.offsetParent && trigger.current.focus() : undefined}
    >
      <input
        {...input}
        id={id}
        type={INPUT_TYPE[mode]}
        name={field.name}
        ref={setRef}
        value={field.value ?? ""}
        onBlur={field.onBlur}
        onChange={(e) => {
          field.onChange(e.target.value);
          onValueChange?.(e.target.value);
        }}
        {...describedBy(id, message, hint)}
        {...(themed ? { className: "md:hidden" } : {})}
      />
      {themed && (
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) field.onBlur();
          }}
        >
          <Popover.Trigger
            ref={trigger}
            aria-label={field.value ? `${label}, ${formatPicked(field.value, mode === "datetime")}` : label}
            aria-required={required || undefined}
            {...describedBy(id, message, hint)}
            className={`hidden h-12 w-full min-w-0 items-center rounded-xl border bg-card pl-9 pr-3 text-left text-sm text-body outline-none focus:border-brand data-[popup-open]:border-brand md:flex ${message ? "border-destructive" : "border-input"}`}
          >
            {field.value ? (
              formatPicked(field.value, mode === "datetime")
            ) : (
              <span className="text-subtle">{mode === "datetime" ? "Select date and time" : mode === "time" ? "Select time" : "Select date"}</span>
            )}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} collisionAvoidance={{ fallbackAxisSide: "none" }} className="z-[70]">
              <Popover.Popup aria-label={`Choose ${label}`} className="max-h-(--available-height) w-[19rem] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
                <DatePickerPopup
                  mode={mode}
                  value={field.value ?? ""}
                  min={min}
                  disablePast={disablePast}
                  required={required}
                  onChange={(v) => {
                    field.onChange(v);
                    onValueChange?.(v);
                  }}
                  onClose={() => setOpen(false)}
                />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </FormField>
  );
}
