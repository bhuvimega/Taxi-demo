"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { QueryParams } from "@/shared/types/api.types";
import { groupByModule, rolePermissionsSchema } from "../schemas/role-permissions";
import { cell, type Row } from "../utils/rows";
import { useAdminAction, useAdminQuery, useAdminSave } from "./use-admin";

/** The start of a picked day ("2026-12-22") in India time, as ISO; addDays = 1 gives the next day. */
const istDayStart = (date: string, addDays = 0) =>
  new Date(Date.parse(`${date}T00:00:00+05:30`) + addDays * 86_400_000).toISOString();

/**
 * Admin bookings list. The filters are a small react-hook-form form: the status and the pickup dates apply at once,
 * reference and mobile apply when the form is submitted (Search).
 */
export function useAdminBookings() {
  const filters = useForm({ defaultValues: { status: "", reference: "", mobile: "", from: "", to: "" } });
  const [status, from, to] = useWatch({ control: filters.control, name: ["status", "from", "to"] });
  const [applied, setApplied] = useState({ mobile: "", reference: "" });
  // A wrong range sends neither date. The API's "to" means "before", so the next day is sent to include the picked day.
  const rangeError = from && to && from > to ? "To date cannot be before From date." : "";
  const range = {
    from: from && !rangeError ? istDayStart(from) : "",
    to: to && !rangeError ? istDayStart(to, 1) : "",
  };
  const list = useAdminQuery("admin/bookings", { status, mobile: applied.mobile, reference: applied.reference, ...range });

  return {
    ...list,
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied({ mobile: v.mobile.trim(), reference: v.reference.trim() })),
    rangeError,
    rangeKey: `${range.from}|${range.to}`,
    clearDates: () => {
      filters.setValue("from", "");
      filters.setValue("to", "");
    },
  };
}

/** Admin payments list: the status filter applies at once; the booking reference applies on Search. */
export function useAdminPayments() {
  const filters = useForm({ defaultValues: { status: "", reference: "" } });
  const status = useWatch({ control: filters.control, name: "status" });
  const [applied, setApplied] = useState("");
  const list = useAdminQuery("admin/payments", { status, reference: applied });

  return { ...list, control: filters.control, search: filters.handleSubmit((v) => setApplied(v.reference.trim())) };
}

/** Pricing rule filters: trip type, vehicle and city, sent to the API as soon as they are picked. */
export function useAdminPricingFilters() {
  const filters = useForm({ defaultValues: { serviceType: "", vehicleCategoryId: "", cityId: "" } });
  const [serviceType, vehicleCategoryId, cityId] = useWatch({ control: filters.control, name: ["serviceType", "vehicleCategoryId", "cityId"] });
  const vehicles = useAdminQuery("admin/vehicle-categories");
  const cities = useAdminQuery("admin/cities");
  const options = (rows: Row[]) => rows.map((r) => ({ value: String(r.id), label: cell(r.name) }));

  return {
    control: filters.control,
    query: { serviceType, vehicleCategoryId, cityId },
    filtered: Boolean(serviceType || vehicleCategoryId || cityId),
    vehicles: { options: options(vehicles.rows), loading: vehicles.loading, error: vehicles.error },
    cities: { options: options(cities.rows), loading: cities.loading, error: cities.error },
    clear: () => filters.reset(),
  };
}

/** Admin settings: the current record, saving it (PATCH) and the "Saved." notice. */
export function useAdminSettings() {
  const { data, loading, error, reload } = useAdminQuery("admin/settings");
  const save = useAdminSave();
  const [saved, setSaved] = useState(false);
  const row = data && typeof data === "object" && !Array.isArray(data) ? (data as Row) : null;

  return {
    row,
    loading,
    error,
    reload,
    saved,
    save: (payload: Row) => save.mutateAsync({ method: "PATCH", path: "admin/settings", body: payload }),
    onSaved: () => {
      setSaved(true);
      reload();
    },
  };
}

/** One admin list with Add / Edit: which record is open in the form, and saving it (POST new, PATCH existing). */
export function useAdminResource(path: string, idField = "id", query?: QueryParams) {
  const list = useAdminQuery(path, query);
  const save = useAdminSave();
  const [editing, setEditing] = useState<Row | "new" | null>(null);

  const submit = (payload: Row) =>
    editing === "new" || editing === null
      ? save.mutateAsync({ method: "POST", path, body: payload })
      : save.mutateAsync({ method: "PATCH", path: `${path}/${encodeURIComponent(String(editing[idField]))}`, body: payload });

  return {
    ...list,
    editing,
    add: () => setEditing("new"),
    edit: (row: Row) => setEditing(row),
    cancel: () => setEditing(null),
    /** After a save: close the form and reload the list. */
    done: () => {
      setEditing(null);
      list.reload();
    },
    submit,
  };
}

/** One role's permissions, grouped by module. An answer of another shape is reported as an error. */
export function useRolePermissions(roleKey: string) {
  const { data, loading, error, reload } = useAdminQuery(`roles/${encodeURIComponent(roleKey)}/permissions`);
  const parsed = rolePermissionsSchema.safeParse(data);
  const permissions = parsed.success ? parsed.data.permissions : [];

  return {
    groups: groupByModule(permissions),
    total: permissions.length,
    loading,
    error: error || (!loading && !parsed.success ? "The permissions answer could not be read." : ""),
    reload,
  };
}

/** Fare preview: works out a fare from the pricing rules (no booking is created) and keeps the last result. */
export function useFarePreview() {
  const run = useAdminAction();
  const [result, setResult] = useState<unknown>(null);
  return {
    result,
    calculate: (payload: Row) => run.mutateAsync({ path: "admin/pricing-rules/preview", body: payload }),
    showResult: (data: unknown) => setResult(data),
  };
}
