// features/admin/schemas/form.ts: describes a form as DATA; entitySchema() turns it into a zod schema that checks it and builds the request body.
// One small spec per API request shape (city, vehicle, pricing rule ...) gives us
// create AND edit forms without hand-writing each one. Pure code, no React.
import { z } from "zod";
import type { Row } from "@/features/admin/utils/rows";

export type FieldSpec = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "bool" | "select" | "multi" | "time" | "date" | "datetime" | "ref";
  required?: boolean;
  options?: { value: string; label: string }[]; // select, multi
  refPath?: string; // ref: list to load the choices from, e.g. "admin/cities"
  refLabel?: string; // ref: field shown to the user (default "name")
  refValue?: string; // ref: field sent to the API (default "id")
  hint?: string;
  defaultValue?: string | boolean | string[];
  group?: string; // heading shown above the first field of a group
  showWhen?: { name: string; value: string }; // shown only while that field has this value
  clearable?: boolean; // the API takes null: emptying a saved value on an edit sends null
};

export type Value = string | boolean | string[];
export type Values = Record<string, Value>;

export function initialValues(spec: FieldSpec[], row?: Row | null): Values {
  const out: Values = {};
  for (const f of spec) {
    const raw = row ? row[f.name] : undefined;

    if (f.type === "bool") out[f.name] = typeof raw === "boolean" ? raw : Boolean(f.defaultValue ?? false);
    else if (f.type === "multi") out[f.name] = Array.isArray(raw) ? raw.map(String) : Array.isArray(f.defaultValue) ? f.defaultValue : [];
    else if (f.type === "datetime") out[f.name] = ""; // never pre-filled: the API stores UTC, the box takes local time
    else if (raw === null || raw === undefined) out[f.name] = typeof f.defaultValue === "string" ? f.defaultValue : "";
    else out[f.name] = String(raw);
  }
  return out;
}

/** An edit leaves empty boxes out, which keeps the saved value: these were emptied, so they are sent as null. */
export function clearedFields(spec: FieldSpec[], row: Row, payload: Row): Row {
  const before = initialValues(spec, row);
  return Object.fromEntries(spec.filter((f) => f.clearable && before[f.name] !== "" && payload[f.name] === undefined).map((f) => [f.name, null]));
}

const TIME = /^\d{2}:\d{2}$/;
const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** "" (or only spaces) counts as not filled in. */
const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

function fieldSchema(f: FieldSpec): z.ZodType {
  if (f.type === "bool") return z.boolean();
  if (f.type === "multi") return f.required ? z.array(z.string()).min(1, "Choose at least one") : z.array(z.string());

  const text = z.string({ error: "Required" }).trim();
  const filled =
    f.type === "number"
      ? text.refine((v) => Number.isFinite(Number(v)), "Enter a number").transform(Number)
      : f.type === "time"
        ? text.regex(TIME, "Use HH:MM, e.g. 22:00")
        : f.type === "datetime"
          ? // The box gives "2026-12-24T07:00". The API wants India time with an offset.
            text.regex(LOCAL_DATETIME, "Choose a date and time").transform((v) => `${v}:00+05:30`)
          : text;

  return z.preprocess(blankToUndefined, f.required ? filled : filled.optional());
}

/**
 * The zod schema for a spec. It checks the values AND turns them into the JSON body:
 * numbers become numbers, date-times get the India offset, empty optional fields are left out.
 */
export function entitySchema(spec: FieldSpec[]): z.ZodType<Record<string, unknown>, Values> {
  // The shape is only known at run time, so the static type is given here: form Values in, request body out.
  return z.object(Object.fromEntries(spec.map((f) => [f.name, fieldSchema(f)]))) as unknown as z.ZodType<Record<string, unknown>, Values>;
}
