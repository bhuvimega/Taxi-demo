"use client";

import { useId, type InputHTMLAttributes } from "react";
import { useController, type FieldValues } from "react-hook-form";
import { FormField, describedBy } from "./FormField";
import { SuggestInput } from "./SuggestInput";
import type { ControlProps } from "./types";

type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "value" | "defaultValue" | "onChange" | "type" | "id">;

export type TextInputProps<T extends FieldValues> = ControlProps<T> &
  NativeInput & {
    type?: "text" | "email" | "tel" | "number" | "url" | "search";
    /** Cleans each keystroke, e.g. digitsOnly. */
    sanitize?: (value: string) => string;
    /** Classes for the <input> itself (`className` styles the wrapper). */
    inputClassName?: string;
    /** Our green suggestion list under the box (type="text" only). The text stays free. Instead of the browser's `list`. */
    suggestions?: readonly string[];
    /** The row shown when no suggestion matches. */
    suggestionsEmpty?: string;
  };

/** Keeps only 0-9 (mobile numbers, OTP codes). */
export const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** A text box tied to a react-hook-form field: <TextInput control={control} name="email" label="Email" type="email" />. */
export function TextInput<T extends FieldValues>({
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
  type = "text",
  sanitize,
  inputClassName,
  suggestions,
  suggestionsEmpty,
  ...input
}: TextInputProps<T>) {
  const id = useId();
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ control, name });
  const message = error || fieldState.error?.message;

  const change = (text: string) => {
    const value = sanitize ? sanitize(text) : text;
    field.onChange(value);
    onValueChange?.(value);
  };

  return (
    <FormField id={id} label={label} hideLabel={hideLabel} required={required} hint={hint} error={message} icon={icon} iconClassName={iconClassName} className={className}>
      {suggestions ? (
        <SuggestInput
          {...input}
          id={id}
          className={inputClassName}
          name={field.name}
          ref={ref}
          value={field.value ?? ""}
          onBlur={field.onBlur}
          onValueChange={change}
          suggestions={suggestions}
          emptyText={suggestionsEmpty}
          {...describedBy(id, message, hint)}
        />
      ) : (
        <input
          {...input}
          id={id}
          type={type}
          className={inputClassName}
          name={field.name}
          ref={ref}
          value={field.value ?? ""}
          onBlur={field.onBlur}
          onChange={(e) => change(e.target.value)}
          {...describedBy(id, message, hint)}
        />
      )}
    </FormField>
  );
}
