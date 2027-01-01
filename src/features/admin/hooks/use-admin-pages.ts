"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { ApiError, errorMessage } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { GOCABXI_API } from "@/shared/endpoints";
import type { QueryParams } from "@/shared/types/api.types";
import { formatWhen } from "@/shared/utils/format-date";
import { get, isObj, str } from "@/shared/utils/pick";
import { adminQueries } from "../api/admin.queries";
import { clearedFields, initialValues, type FieldSpec } from "../schemas/form";
import { healthSchema, readySchema } from "../schemas/health";
import { groupByModule, rolePermissionsSchema } from "../schemas/role-permissions";
import { couponFields, vendorSpec } from "../schemas/specs";
import { cell, pretty, type Row } from "../utils/rows";
import { couponBody, couponList, couponRecord, couponRow, couponView, redemptionList, type CouponChoices } from "../utils/coupons";
import { hasOpenException, tripRecord, tripRow, tripStatus, withoutSecrets } from "../utils/trip";
import { withVehicleType } from "../utils/vehicle";
import { vendorBody, vendorRow, vendorView } from "../utils/vendor";
import { categoryChoices, summaryCounts, ticketList, ticketRecord, slaList, enquiryList } from "../utils/support";
import { useFormOptions } from "@/features/contact";
import { refundList } from "../utils/refunds";
import { adminRatings } from "@/features/bookings/utils/rating";
import { settlementList, settlementView } from "../utils/settlements";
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
  // The API documents "mobile" as the passenger mobile but also returns other numbers, so the rows are checked here too.
  const digits = applied.mobile.replace(/\D/g, "");
  const rows = digits
    ? list.rows.filter((r) => String(get(r, "passenger.mobile") ?? "").replace(/\D/g, "").includes(digits))
    : list.rows;

  return {
    ...list,
    rows,
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied({ mobile: v.mobile.trim(), reference: v.reference.trim() })),
    rangeError,
    rangeKey: `${range.from}|${range.to}`,
    /** Empties all five boxes and drops the searched reference and mobile, so the full list shows again. */
    clear: () => {
      filters.reset();
      setApplied({ mobile: "", reference: "" });
    },
  };
}

/**
 * Bookings picked up today in India, using the Bookings page's from / to filter.
 * The count shown is the length of the returned list, since the API gives no total.
 */
export function useAdminTodayPickups() {
  const [today] = useState(() => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)); // the date in India now
  return useAdminQuery("admin/bookings", { from: istDayStart(today), to: istDayStart(today, 1) });
}

/**
 * One booking's dispatch: its state, the three actions and the vendor picked for a direct assignment.
 * Every action refreshes the admin lists (the booking and the queue included), also when the API refuses it.
 */
export function useAdminDispatch(path: string) {
  const state = useAdminQuery(`${path}/dispatch`);
  const [action, setAction] = useState<"auto" | "offer" | "assign" | null>(null);
  const [done, setDone] = useState(""); // the success message of the last action
  const autoSave = useAdminSave();
  const save = useAdminSave();
  const client = useQueryClient();
  const picker = useForm({ defaultValues: { vendorId: "" } });
  const vendorId = useWatch({ control: picker.control, name: "vendorId" });
  const vendors = useAdminQuery(action === "assign" ? "admin/vendors" : null, { status: "active" });

  // A success refreshes by itself (see adminMutations.save). A refusal (409, 400) may mean the booking has moved on.
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.admin.all });
  const post = (key: string, message: string) => (body: Row) =>
    save.mutateAsync({ method: "POST", path: `${path}/dispatch/${key}`, body }).then(
      () => setDone(message),
      (e: unknown) => {
        refresh();
        throw e;
      },
    );

  return {
    ...state,
    action,
    done,
    open: (next: "auto" | "offer" | "assign") => {
      setDone("");
      autoSave.reset();
      picker.reset();
      setAction(next);
    },
    close: () => setAction(null),
    busy: autoSave.isPending || save.isPending,
    autoBusy: autoSave.isPending,
    autoError: autoSave.isError ? errorMessage(autoSave.error) : "",
    /** Sends the confirmed auto dispatch. The dialog closes first, so it cannot be confirmed twice. */
    auto: () => {
      setAction(null);
      autoSave.mutate(
        { method: "POST", path: `${path}/dispatch/auto`, body: undefined },
        { onSuccess: () => setDone("Auto dispatch request sent."), onError: refresh },
      );
    },
    offer: post("offer", "Offer sent."),
    assign: post("assign", "Driver and vehicle assigned."),
    control: picker.control,
    vendorId,
    vendors: { options: vendors.rows.map((r) => ({ value: String(r.id), label: cell(r.displayName) })), loading: vendors.loading, error: vendors.error },
  };
}

/** Admin trips list: the status and open exception filters, both sent to the API at once. */
export function useAdminTrips() {
  const filters = useForm({ defaultValues: { status: "", openException: "" } });
  const [status, openException] = useWatch({ control: filters.control, name: ["status", "openException"] });
  const list = useAdminQuery("admin/trips", { status, openException });
  // An answer with no list in it, or no booking reference on its rows, is not one the table can show.
  const rows = list.rows.map(tripRow);
  const unread =
    rows.length > 0
      ? !rows.some((r) => r.reference)
      : isObj(list.data) && !["items", "data", "results", "rows"].some((key) => Array.isArray((list.data as Row)[key]));

  return { ...list, rows, records: list.rows, unread, control: filters.control, filterKey: `${status}|${openException}` };
}

/**
 * One booking's trip and which admin actions its state allows (the API has the last word).
 * An open exception is read from the trip, and also from the API's own list of trips with one.
 */
export function useAdminTrip(reference: string) {
  const path = `admin/bookings/${encodeURIComponent(reference)}/trip`;
  const record = useAdminQuery(path);
  const exceptions = useAdminQuery("admin/trips", { openException: "true" });
  const status = tripStatus(record.data);
  const open = hasOpenException(record.data) || exceptions.rows.some((r) => tripRow(r).reference === reference);

  return {
    ...record,
    path,
    shown: withoutSecrets(tripRecord(record.data)),
    exceptionsError: exceptions.error,
    reloadExceptions: exceptions.reload,
    allowed: [
      ...(open ? ["resolve-exception"] : []),
      ...(["assigned", "confirmed", "en_route", "arrived"].includes(status) ? ["start"] : []),
      ...(status === "started" ? ["complete"] : []),
    ],
  };
}

/**
 * One booking's final fare. A 400, 404 or 409 means there is none to show (yet), so its message is not an error.
 */
export function useAdminFinalFare(reference: string) {
  const q = useQuery(adminQueries.resource(GOCABXI_API.admin.finalFare(reference)));
  const none = q.error instanceof ApiError && [400, 404, 409].includes(q.error.status);
  return {
    loading: q.isPending,
    data: q.data ?? null,
    none: none ? errorMessage(q.error) : "",
    error: q.isError && !none ? errorMessage(q.error) : "",
    reload: () => void q.refetch(),
  };
}

/** Admin refunds list: the status picked in the filter applies on Search and is sent to the API. */
export function useAdminRefunds() {
  const filters = useForm({ defaultValues: { status: "" } });
  const [status, setStatus] = useState("");
  const list = useAdminQuery(GOCABXI_API.admin.refunds, { status });
  const client = useQueryClient();

  return {
    ...list,
    ...refundList(list.data),
    status,
    control: filters.control,
    search: filters.handleSubmit((v) => setStatus(v.status)),
    /** Asks the API again. Rejects when it could not, so the caller knows the screen is not up to date. */
    refresh: () => client.invalidateQueries({ queryKey: queryKeys.admin.all }, { throwOnError: true }),
  };
}

/** The vendors list as dropdown choices, and each vendor's name by id. */
function useVendorChoices() {
  const vendors = useAdminQuery("admin/vendors");
  const options = vendors.rows.map((r) => ({ value: String(r.id), label: cell(r.displayName) }));
  return { options, names: new Map(options.map((o) => [o.value, o.label])), loading: vendors.loading, error: vendors.error };
}

/** Asks every admin list again. Rejects when it could not, so the caller knows the screen is not up to date. */
function useAdminRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: queryKeys.admin.all }, { throwOnError: true });
}

/** Admin settlements list: the vendor and status picked in the filters apply on Search and are sent to the API. */
export function useAdminSettlements() {
  const filters = useForm({ defaultValues: { vendorId: "", status: "" } });
  const [applied, setApplied] = useState({ vendorId: "", status: "" });
  const list = useAdminQuery(GOCABXI_API.admin.settlements, applied);
  const vendors = useVendorChoices();

  return {
    ...list,
    ...settlementList(list.data, vendors.names),
    vendors,
    filterKey: `${applied.vendorId}|${applied.status}`,
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied(v)),
    refresh: useAdminRefresh(),
  };
}

/** One settlement: what to show of it and its status, which decides the actions. */
export function useAdminSettlement(reference: string) {
  const record = useAdminQuery(GOCABXI_API.admin.settlement(reference));
  const vendors = useVendorChoices();

  return { ...record, ...settlementView(record.data, vendors.names), refresh: useAdminRefresh() };
}

/** The trip types, vehicle types and pickup cities a coupon can be limited to, as ids with their names. */
function useCouponChoices(): CouponChoices {
  const types = useAdminQuery("admin/service-types");
  const vehicles = useAdminQuery("admin/vehicle-categories");
  const cities = useAdminQuery("admin/cities");
  const options = (rows: Row[]) => rows.map((r) => ({ value: String(r.id ?? r.key), label: str(r.name) ?? pretty(String(r.key ?? "")) }));
  return { serviceTypeIds: options(types.rows), vehicleCategoryIds: options(vehicles.rows), cityIds: options(cities.rows) };
}

/** Admin coupons list: the status and search text apply on Search and are sent to the API; also the "Add new" form. */
export function useAdminCoupons() {
  const filters = useForm({ defaultValues: { status: "", q: "" } });
  const [applied, setApplied] = useState({ status: "", q: "" });
  const list = useAdminQuery(GOCABXI_API.admin.coupons, applied);
  const fields = couponFields(false, useCouponChoices());
  const save = useAdminSave();

  return {
    ...list,
    ...couponList(list.data),
    filterKey: `${applied.status}|${applied.q}`,
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied({ status: v.status, q: v.q.trim() })),
    fields,
    create: async (payload: Row) => save.mutateAsync({ method: "POST", path: GOCABXI_API.admin.coupons, body: couponBody(payload, null) }),
    creating: save.isPending,
    refresh: useAdminRefresh(),
  };
}

/** Admin support: the counts, and the tickets for the chosen filters (applied on Search). */
export function useAdminTickets() {
  const none = { status: "", priority: "", category: "", team: "", breached: false, escalated: false, q: "" };
  const filters = useForm({ defaultValues: none });
  const [applied, setApplied] = useState(none);
  const { breached, escalated, ...query } = applied;
  const list = useAdminQuery(GOCABXI_API.admin.tickets, { ...query, ...(breached ? { breached: true } : {}), ...(escalated ? { escalated: true } : {}) });
  const summary = useAdminQuery(GOCABXI_API.admin.supportSummary);
  const categories = categoryChoices(useAdminQuery(GOCABXI_API.admin.supportCategories).data);

  return {
    ...list,
    ...ticketList(list.data, categories),
    categories,
    counts: summaryCounts(summary.data),
    summaryError: summary.error,
    filterKey: JSON.stringify(applied),
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied({ ...v, q: v.q.trim() })),
    refresh: useAdminRefresh(),
  };
}

/** Admin enquiries from the contact form: the filters apply on Search. The API sends one page at a time. */
export function useAdminEnquiries() {
  const none = { type: "", status: "", q: "" };
  const filters = useForm({ defaultValues: none });
  const [applied, setApplied] = useState({ ...none, page: 1 });
  const list = useAdminQuery(GOCABXI_API.admin.enquiries, applied);
  // The type names are the ones the public form offers.
  const types = useFormOptions().data?.types ?? [];

  return {
    ...list,
    ...enquiryList(list.data, types),
    types,
    page: applied.page,
    setPage: (page: number) => setApplied((a) => ({ ...a, page })),
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied({ ...v, q: v.q.trim(), page: 1 })),
    refresh: useAdminRefresh(),
  };
}

/** The trips on the road, read again every 30 seconds while the tab is visible. */
export function useAdminLiveTrips() {
  return useQuery({ ...adminQueries.liveTrips(), refetchInterval: 30_000 });
}

/** One trip's tracking. Read only when asked (refetch), never by itself, and not kept for a later visit. */
export function useAdminTripRoute(reference: string) {
  return useQuery({ ...adminQueries.tripRoute(reference), enabled: false, gcTime: 0 });
}

/** Admin ratings: the filters apply on Search and are sent to the API. Days are whole days in India. */
export function useAdminRatings() {
  const none = { maxStars: "", hidden: "", vendorId: "", driverId: "", from: "", to: "" };
  const filters = useForm({ defaultValues: none });
  const [from, to] = useWatch({ control: filters.control, name: ["from", "to"] });
  const [applied, setApplied] = useState(none);
  const rangeError = from && to && from > to ? "To date cannot be before From date." : "";
  // from and to are sent as the picked days (YYYY-MM-DD, India); the API includes the whole "to" day.
  const list = useAdminQuery(GOCABXI_API.admin.ratings, applied);
  const vendors = useVendorChoices();
  const drivers = useAdminQuery("admin/drivers");

  return {
    ...list,
    ...adminRatings(list.data),
    vendors: vendors.options,
    drivers: drivers.rows.map((r) => ({ value: String(r.id), label: cell(r.fullName) })),
    rangeError,
    filterKey: JSON.stringify(applied),
    control: filters.control,
    search: filters.handleSubmit((v) => {
      if (!(v.from && v.to && v.from > v.to)) setApplied(v);
    }),
    refresh: useAdminRefresh(),
  };
}

/** The support SLA times, one row per priority. */
export function useAdminSla() {
  const list = useAdminQuery(GOCABXI_API.admin.supportSla);

  return { ...list, ...slaList(list.data), refresh: useAdminRefresh() };
}

/** One support ticket. */
export function useAdminTicket(number: string) {
  const record = useAdminQuery(GOCABXI_API.admin.ticket(number));
  const categories = categoryChoices(useAdminQuery(GOCABXI_API.admin.supportCategories).data);

  return {
    ...record,
    ticket: ticketRecord(record.data, categories),
    refresh: useAdminRefresh(),
  };
}

/** One coupon: what to show of it, its status (which decides the actions), the edit form and its redemptions. */
export function useAdminCoupon(id: string) {
  const path = GOCABXI_API.admin.coupon(id);
  const record = useAdminQuery(path);
  const used = useAdminQuery(GOCABXI_API.admin.couponRedemptions(id));
  const choices = useCouponChoices();
  const save = useAdminSave();
  const fields = couponFields(true, choices);
  const row = couponRow(record.data);
  const coupon = couponRecord(record.data);

  return {
    ...record,
    shown: couponView(record.data, choices),
    title: str(coupon.code) ?? str(coupon.name) ?? "Coupon",
    status: String(coupon.status ?? coupon.couponStatus ?? coupon.state ?? "").toLowerCase(),
    row,
    fields,
    update: async (payload: Row) => {
      const body = couponBody(payload, initialValues(fields, row));
      if (Object.keys(body).length === 0) return null;
      return save.mutateAsync({ method: "PATCH", path, body });
    },
    redemptions: { ...redemptionList(used.data), loading: used.loading, error: used.error, reload: used.reload },
    refresh: useAdminRefresh(),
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
export function useAdminResource(path: string, idField = "id", query?: QueryParams, toRow?: (record: Row) => Row, toBody?: (values: Row, editing: Row | null) => Row, spec: FieldSpec[] = []) {
  const list = useAdminQuery(path, query);
  const save = useAdminSave();
  const [editing, setEditing] = useState<Row | "new" | null>(null);

  // `toRow` and `toBody` are for records whose form is not shaped like the API (see utils/policy).
  const submit = async (payload: Row) => {
    const current = editing === "new" ? null : editing;
    const values = toBody ? toBody(payload, current) : payload;
    const body = current === null ? values : { ...values, ...clearedFields(spec, current, payload) };
    if (current === null) return save.mutateAsync({ method: "POST", path, body });
    if (Object.keys(body).length === 0) return null;
    return save.mutateAsync({ method: "PATCH", path: `${path}/${encodeURIComponent(String(current[idField]))}`, body });
  };

  return {
    ...list,
    rows: toRow ? list.rows.map(toRow) : list.rows,
    editing,
    add: () => setEditing("new"),
    edit: (row: Row) => setEditing(row),
    cancel: () => setEditing(null),
    saving: save.isPending,
    refresh: useAdminRefresh(),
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

export type HealthCheck = {
  loading: boolean;
  state: string;
  ok: boolean;
  message?: string;
  lines: { label: string; value: string; ok: boolean }[];
};

/** The "Database" and "Redis" lines, only for the ones the answer has. */
const services = (body: unknown) =>
  (["database", "redis"] as const).flatMap((key) => {
    const value = isObj(body) ? str(body[key]) : null;
    return value ? [{ label: key === "database" ? "Database" : "Redis", value, ok: value === "up" }] : [];
  });

/** A check that got no good answer. No answer at all (status 0) is "unreachable", which is not "not ready". */
const failed = (error: unknown): HealthCheck => {
  const status = error instanceof ApiError ? error.status : null;
  if (status === 0) return { loading: false, state: "API unreachable", ok: false, message: errorMessage(error), lines: [] };
  return { loading: false, state: "Check failed", ok: false, message: status ? `The server answered with status ${status}.` : errorMessage(error), lines: [] };
};

const unreadable: HealthCheck = { loading: false, state: "Check failed", ok: false, message: "The answer could not be read.", lines: [] };
const checking: HealthCheck = { loading: true, state: "", ok: false, lines: [] };

/** API and readiness status (GET /health and GET /health/ready), with Refresh. */
export function useAdminHealth() {
  const api = useQuery(adminQueries.health(GOCABXI_API.health));
  const ready = useQuery(adminQueries.health(`${GOCABXI_API.health}/ready`));

  const apiCheck = (): HealthCheck => {
    if (api.isPending) return checking;
    if (api.isError) return failed(api.error);
    const parsed = healthSchema.safeParse(api.data);
    if (!parsed.success) return unreadable;
    const ok = parsed.data.status === "ok";
    return { loading: false, state: ok ? "Online" : "Not OK", ok, message: `Server time: ${formatWhen(parsed.data.timestamp)}`, lines: [] };
  };

  const readyCheck = (): HealthCheck => {
    if (ready.isPending) return checking;
    if (ready.isError) {
      const e = ready.error;
      if (e instanceof ApiError && e.status === 503) return { loading: false, state: "Not ready", ok: false, lines: services(e.data) };
      return failed(e);
    }
    const parsed = readySchema.safeParse(ready.data);
    if (!parsed.success) return unreadable;
    const ok = parsed.data.status === "ok";
    return { loading: false, state: ok ? "Ready" : "Not ready", ok, lines: services(parsed.data) };
  };

  return {
    api: apiCheck(),
    ready: readyCheck(),
    refreshing: api.isFetching || ready.isFetching,
    refresh: () => {
      void api.refetch();
      void ready.refetch();
    },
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

/** The vendor form's boxes, with the city and vehicle type choices loaded from the admin lists. */
function useVendorSpec(editing = false) {
  const cities = useAdminQuery("admin/cities");
  const vehicles = useAdminQuery("admin/vehicle-categories");
  const options = (rows: Row[]) => rows.map((r) => ({ value: String(r.id), label: cell(r.name) }));
  return vendorSpec(options(cities.rows), options(vehicles.rows), editing);
}

/** Admin vendors: the status filter applies at once, the search text on Search; also the "Add new" form. */
export function useAdminVendors() {
  const fields = useVendorSpec();
  const filters = useForm({ defaultValues: { status: "", q: "" } });
  const status = useWatch({ control: filters.control, name: "status" });
  const [applied, setApplied] = useState("");
  const list = useAdminQuery("admin/vendors", { status, q: applied });
  const save = useAdminSave();
  const [adding, setAdding] = useState(false);

  return {
    ...list,
    control: filters.control,
    search: filters.handleSubmit((v) => setApplied(v.q.trim())),
    filterKey: `${status}|${applied}`,
    adding,
    add: () => setAdding(true),
    close: () => setAdding(false),
    fields,
    create: async (payload: Row) => save.mutateAsync({ method: "POST", path: "admin/vendors", body: vendorBody(payload) }),
  };
}

/** A list of what vendors own: the status, vendor and expiry filters go to the API; the search looks through the loaded rows. */
function useVendorOwnedList(path: string) {
  const filters = useForm({ defaultValues: { status: "", vendorId: "", expiringWithinDays: "", q: "" } });
  const [status, vendorId, expiringWithinDays, q] = useWatch({ control: filters.control, name: ["status", "vendorId", "expiringWithinDays", "q"] });
  const list = useAdminQuery(path, { status, vendorId, expiringWithinDays });
  const vendors = useAdminQuery("admin/vendors");
  const words = q.trim().toLowerCase();
  const rows = words ? list.rows.filter((r) => Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(words))) : list.rows;

  return {
    ...list,
    rows,
    control: filters.control,
    filterKey: `${status}|${vendorId}|${expiringWithinDays}|${words}`,
    vendors: { options: vendors.rows.map((r) => ({ value: String(r.id), label: cell(r.displayName) })), loading: vendors.loading, error: vendors.error },
  };
}

export const useAdminDrivers = () => useVendorOwnedList("admin/drivers");

/** Admin fleet: the vendors' vehicles, each with its vehicle type's name. */
export function useAdminVehicles() {
  const list = useVendorOwnedList("admin/vehicles");
  const types = useAdminQuery("admin/vehicle-categories");
  return { ...list, rows: list.rows.map((r) => withVehicleType(r, types.rows)) };
}

/** One vehicle of a vendor, with its vehicle type's name. */
export function useAdminVehicle(path: string) {
  const record = useAdminQuery(path);
  const types = useAdminQuery("admin/vehicle-categories");
  return { ...record, shown: isObj(record.data) ? withVehicleType(record.data, types.rows) : record.data };
}

/** One vendor's two forms: its details (PATCH) and its commercial terms (GET, then PUT). */
export function useAdminVendorForms(path: string, data: unknown) {
  const terms = useAdminQuery(`${path}/commercial-terms`);
  const save = useAdminSave();
  const fields = useVendorSpec(true);
  const row = vendorRow(data); // the edit form is flat
  const termsRows = terms.rows.length > 0 ? terms.rows : isObj(terms.data) && Object.keys(terms.data).length > 0 ? [terms.data] : [];

  return {
    fields,
    row,
    shown: vendorView(data, fields),
    terms,
    termsRows,
    update: async (payload: Row) => {
      const body = vendorBody(payload, initialValues(fields, row), data);
      if (Object.keys(body).length === 0) return null;
      return save.mutateAsync({ method: "PATCH", path, body });
    },
    /** Only the number that belongs to the chosen model is sent. */
    saveTerms: async ({ commissionPercent, fixedPayout, ...rest }: Record<string, unknown>) => {
      const commission = rest.model === "commission";
      if ((commission ? commissionPercent : fixedPayout) === undefined)
        throw new ApiError(400, commission ? "Enter the commission percent." : "Enter the fixed payout.");
      const body = commission ? { ...rest, commissionPercent } : { ...rest, fixedPayout };
      return save.mutateAsync({ method: "PUT", path: `${path}/commercial-terms`, body });
    },
  };
}
