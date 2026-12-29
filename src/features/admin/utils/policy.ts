// features/admin/utils/policy.ts: the cancellation policy form is flat; the API wants the time windows as a list.
import { ApiError } from "@/shared/api/api-error";
import { get, num, str } from "@/shared/utils/pick";
import { humanize } from "@/shared/utils/format-text";
import { cancellationFields, POLICY_WINDOWS } from "../schemas/specs";
import { initialValues } from "../schemas/form";
import type { Row } from "./rows";

const NUMBERS = Array.from({ length: POLICY_WINDOWS }, (_, i) => i + 1);
const BOXES = new Set(NUMBERS.flatMap((n) => [`hours${n}`, `percent${n}`, `fixed${n}`]));

const windowsOf = (policy: Row): unknown[] => (Array.isArray(policy.windows) ? policy.windows : []);

/** A policy as a table row and as the edit form's row. */
export function policyRow(policy: Row): Row {
  const windows = windowsOf(policy);
  const boxes = windows.slice(0, POLICY_WINDOWS).flatMap((w, i) => [
    [`hours${i + 1}`, get(w, "minHoursBefore")],
    [`percent${i + 1}`, get(w, "chargePercent")],
    [`fixed${i + 1}`, get(w, "fixedCharge")],
  ]);
  const type = str(policy.serviceType);
  return {
    ...policy,
    ...Object.fromEntries(boxes),
    appliesTo: type ? humanize(type) : "All other trips",
    rules: windows.map((w) => `${get(w, "minHoursBefore")}h+: ${get(w, "chargePercent")}%`).join(", "),
    startsAt: policy.effectiveFrom ?? null,
    endsAt: policy.effectiveUntil ?? null,
  };
}

/** The boxes as the API's `windows`, earliest first. */
function toWindows(values: Row) {
  const windows = NUMBERS.flatMap((n) => {
    const [hours, percent, fixed] = [num(values[`hours${n}`]), num(values[`percent${n}`]), num(values[`fixed${n}`])];
    if (hours === null && percent === null && fixed === null) return [];
    if (hours === null || percent === null) throw new ApiError(400, `Time window ${n}: enter both the hours and the charge %.`);
    return [{ minHoursBefore: hours, chargePercent: percent, ...(fixed === null ? {} : { fixedCharge: fixed }) }];
  });
  if (windows.length === 0) throw new ApiError(400, "Enter at least one time window.");
  return windows.sort((a, b) => b.minHoursBefore - a.minHoursBefore);
}

/** Form values -> request body. A new policy sends every filled box; editing sends only what changed. */
export function policyBody(values: Row, editing: Row | null): Row {
  const before: Row = editing ? initialValues(cancellationFields, editing) : {};
  const body: Row = Object.fromEntries(
    Object.entries(values).filter(([box, v]) => !BOXES.has(box) && v !== undefined && (!editing || String(v) !== String(before[box]))),
  );

  // The windows go together. Emptying a window's boxes removes it.
  if (editing && ![...BOXES].some((box) => String(values[box] ?? "") !== String(before[box] ?? ""))) return body;
  if (editing && windowsOf(editing).length > POLICY_WINDOWS)
    throw new ApiError(400, `This policy has more than ${POLICY_WINDOWS} time windows, so they cannot be changed here.`);
  return { ...body, windows: toWindows(values) };
}
