"use client";

import { Fragment } from "react";
import { useWatch } from "react-hook-form";
import type { FieldSpec, Values } from "@/features/admin/schemas/form";
import { cell } from "@/features/admin/utils/rows";
import { useAdminQuery } from "../hooks/use-admin";
import { useEntityForm } from "../hooks/use-admin-forms";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import {
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Select,
  TextArea,
  TextInput,
  type ControlProps,
} from "@/components/form";
import type { Row } from "@/features/admin/utils/rows";

type Props = {
  spec: FieldSpec[];
  row?: Row | null;
  submitLabel: string;
  /** Must reject (throw) when the save fails; the message is shown under the form. */
  onSubmit: (payload: Record<string, unknown>) => Promise<unknown>;
  onDone?: (data: unknown) => void;
  onCancel?: () => void;
};

type FieldProps = { f: FieldSpec; control: ControlProps<Values>["control"] };

/** A dropdown whose choices come from another admin list (e.g. cities). */
function RefSelect({ f, control }: FieldProps) {
  const { rows, loading, error } = useAdminQuery(f.refPath ?? null);
  const valueKey = f.refValue ?? "id";
  const labelKey = f.refLabel ?? "name";
  return (
    <Select
      control={control}
      name={f.name}
      label={f.label}
      required={f.required}
      hint={f.hint}
      error={error || undefined}
      disabled={loading}
      placeholder={
        loading ? "Loading..." : f.required ? "Choose..." : "Any / none"
      }
      options={rows.map((r) => ({
        value: String(r[valueKey]),
        label: cell(r[labelKey]),
      }))}
    />
  );
}

/** One spec field -> the matching shared input. */
function SpecField({ f, control }: FieldProps) {
  const common = {
    control,
    name: f.name,
    label: f.label,
    required: f.required,
    hint: f.hint,
  };
  switch (f.type) {
    case "bool":
      return <Checkbox {...common} />;
    case "multi":
      return <CheckboxGroup {...common} options={f.options ?? []} />;
    case "select":
      return (
        <Select
          {...common}
          placeholder={f.required ? "Choose..." : "Default"}
          options={f.options ?? []}
        />
      );
    case "ref":
      return <RefSelect f={f} control={control} />;
    case "textarea":
      return <TextArea {...common} rows={3} />;
    case "date":
      return <DatePicker {...common} mode="date" />;
    case "datetime":
      return <DatePicker {...common} mode="datetime" variant="themed" />;
    case "number":
      return <TextInput {...common} type="number" step="any" />;
    case "time":
      return <TextInput {...common} placeholder="HH:MM" inputMode="numeric" />;
    default:
      return <TextInput {...common} />;
  }
}

export function EntityForm({
  spec,
  row,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: Props) {
  const { control, apiError, busy, submit } = useEntityForm({
    spec,
    row,
    onSubmit,
    onDone,
  });
  const values = useWatch({ control });

  return (
    <form onSubmit={submit} className="grid gap-x-4 gap-y-5 sm:grid-cols-2" noValidate>
      {spec.filter((f) => !f.showWhen || values[f.showWhen.name] === f.showWhen.value).map((f) => (
        <Fragment key={f.name}>
          {f.group && (
            <h3 className="border-b pb-2 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:col-span-2">
              {f.group}
            </h3>
          )}
          <div
            className={
              f.type === "textarea" || f.type === "multi" ? "sm:col-span-2" : ""
            }
          >
            <SpecField f={f} control={control} />
          </div>
        </Fragment>
      ))}

      <FormError className="sm:col-span-2">{apiError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <Button
          type="submit"
          size="none"
          className="h-12 w-full rounded-xl px-6 sm:w-auto"
          disabled={busy}
        >
          {busy ? "Saving..." : submitLabel}
        </Button>
        {onCancel && (
          <Button
            size="none"
            className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 sm:w-auto"
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
