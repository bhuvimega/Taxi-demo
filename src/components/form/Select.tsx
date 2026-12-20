"use client";

import { useId, useRef, type SelectHTMLAttributes } from "react";
import { useController, type FieldValues } from "react-hook-form";
import { FormField, describedBy } from "./FormField";
import { ThemedSelect } from "./ThemedSelect";
import type { ControlProps } from "./types";

export type SelectOption = { value: string; label: string; disabled?: boolean };

type NativeSelect = Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "value" | "defaultValue" | "onChange" | "id" | "multiple">;

export type SelectProps<T extends FieldValues> = ControlProps<T> &
  NativeSelect & {
    /** Plain strings are used as both value and label. */
    options: readonly (SelectOption | string)[];
    /** A first "Choose..." row with the value "". `placeholderDisabled` stops it being picked again. */
    placeholder?: string;
    placeholderDisabled?: boolean;
    /** native = the browser list (default). themed = our green list from md up (phones keep the native select). */
    variant?: "native" | "themed";
  };

const toOption = (o: SelectOption | string): SelectOption => (typeof o === "string" ? { value: o, label: o } : o);

/** A dropdown tied to a react-hook-form field. The value is always a string. */
export function Select<T extends FieldValues>({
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
  options,
  placeholder,
  placeholderDisabled,
  variant = "native",
  ...select
}: SelectProps<T>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const themed = variant === "themed";
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ control, name });
  const message = error || fieldState.error?.message;
  const current = options.map(toOption).find((o) => o.value === (field.value ?? ""));

  return (
    <FormField id={id} label={label} hideLabel={hideLabel} required={required} hint={hint} error={message} icon={icon} iconClassName={iconClassName} className={className}
      select
      // The select is hidden from md up, so its label would do nothing: a label click focuses the visible trigger.
      onLabelClick={themed ? () => trigger.current?.offsetParent && trigger.current.focus() : undefined}
    >
      <select
        {...select}
        id={id}
        name={field.name}
        ref={ref}
        value={field.value ?? ""}
        onBlur={field.onBlur}
        onChange={(e) => {
          field.onChange(e.target.value);
          onValueChange?.(e.target.value);
        }}
        {...describedBy(id, message, hint)}
        {...(themed ? { className: "md:hidden" } : {})}
      >
        {placeholder !== undefined && (
          <option value="" disabled={placeholderDisabled}>
            {placeholder}
          </option>
        )}
        {options.map(toOption).map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {themed && (
        <ThemedSelect
          ref={trigger}
          value={field.value ?? ""}
          onValueChange={(v) => {
            field.onChange(v);
            onValueChange?.(v);
          }}
          onClose={field.onBlur}
          options={options.map(toOption)}
          placeholder={placeholder}
          clearable={!placeholderDisabled}
          listLabel={label}
          disabled={select.disabled}
          aria-label={current?.value ? `${label}, ${current.label}` : label}
          aria-required={required || undefined}
          {...describedBy(id, message, hint)}
          className={`hidden md:flex ${icon ? "pl-9" : "pl-3"} ${message ? "border-destructive" : "border-input"}`}
        />
      )}
    </FormField>
  );
}
