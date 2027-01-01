// features/admin/utils/support.ts: reads admin support tickets and enquiries, and builds the request bodies.
// The request bodies are as the API documents them. It does not describe its answers, so every field name read here is
// NOT CONFIRMED.
import { ApiError } from "@/shared/api/api-error";
import { formatWhen } from "@/shared/utils/format-date";
import { labelFromKey } from "@/shared/utils/format-text";
import { get, isObj, num, pick, str } from "@/shared/utils/pick";
import type { FieldSpec } from "../schemas/form";
import { extractRows, pretty, type Row } from "./rows";

/** NOT CONFIRMED: likely names. */
const NUMBER = ["number", "ticketNumber", "reference"];
const SUBJECT = ["subject", "title"];
const STATUS = ["status"];
const PRIORITY = ["priority"];
const CATEGORY = ["category.name", "categoryName", "category.key", "category"];
const TEAM = ["team", "assignedTeam"];
const ASSIGNEE = ["assignee.fullName", "assignee.name", "assignedTo.fullName", "assignedTo.name", "assigneeName"];
const ASSIGNED_ID = ["assigneeId", "assignee.id", "assignedToId"];
const CUSTOMER_NAME = ["customer.fullName", "customer.name", "customerName", "requester.fullName", "user.fullName"];
const CUSTOMER_MOBILE = ["customer.mobile", "customerMobile", "requester.mobile", "user.mobile", "mobile"];
const BOOKING = ["bookingReference", "booking.reference", "booking"];
const UPDATED = ["updatedAt", "lastMessageAt", "lastActivityAt", "updated_at"];
const CREATED = ["createdAt", "raisedAt", "created_at"];
const ESCALATED = ["escalated", "isEscalated", "escalatedAt"];
const BREACHED = ["breached", "isBreached", "slaBreached", "sla.breached"];
const RESPONSE_BREACHED = ["responseBreached", "firstResponseBreached", "sla.responseBreached"];
const RESOLUTION_BREACHED = ["resolutionBreached", "sla.resolutionBreached"];
const RESPONSE_DUE = ["firstResponseDueAt", "responseDueAt", "sla.responseDueAt", "sla.firstResponseDueAt"];
const RESOLUTION_DUE = ["resolutionDueAt", "resolveDueAt", "sla.resolutionDueAt"];
const MESSAGES = ["messages", "thread", "replies", "comments"];
const BODY = ["body", "message", "text", "content"];
const SENT = ["createdAt", "sentAt", "at", "created_at"];
const SENDER = ["authorType", "senderType", "author.type", "sender.type", "author.role", "sender.role", "authorRole", "from"];
const STAFF = ["fromStaff", "isStaff", "fromSupport"];
const AUTHOR = ["author.fullName", "author.name", "sender.fullName", "sender.name", "authorName"];

const words = (v: unknown) => (str(v) ? pretty(String(v).toLowerCase()) : "");

export const TICKET_STATUSES = ["open", "in_progress", "waiting_on_customer", "resolved", "closed"].map((value) => ({ value, label: pretty(value) }));
export const PRIORITIES = ["low", "medium", "high", "critical"].map((value) => ({ value, label: pretty(value) }));
export const TEAMS = ["support", "operations", "finance"].map((value) => ({ value, label: pretty(value) }));

export type Choice = { value: string; label: string; active?: boolean };

export function categoryChoices(data: unknown): Choice[] {
  const own = get(data, "categories");
  const list = Array.isArray(own) ? own.filter(isObj) : extractRows(data);
  return list.flatMap((c) => {
    const key = str(pick(c, ["key"]));
    return key ? [{ value: key, label: str(pick(c, ["name", "title", "label"])) ?? labelFromKey(key), active: get(c, "isActive") !== false }] : [];
  });
}

const categoryName = (t: unknown, categories: Choice[]) => {
  const value = str(pick(t, CATEGORY));
  return categories.find((c) => c.value === value)?.label ?? value ?? "";
};

/** "Breached", "Escalated": only what the API says. */
function marksOf(t: unknown) {
  const response = pick(t, RESPONSE_BREACHED) === true;
  const resolution = pick(t, RESOLUTION_BREACHED) === true;
  const escalated = pick(t, ESCALATED);
  return [
    response && "Response time breached",
    resolution && "Resolution time breached",
    !response && !resolution && pick(t, BREACHED) === true && "Breached",
    Boolean(escalated) && "Escalated",
  ].filter((m): m is string => Boolean(m));
}

const assigneeOf = (t: unknown) => str(pick(t, ASSIGNEE)) ?? (str(pick(t, ASSIGNED_ID)) ? "Assigned" : "");
const time = (at: unknown) => Date.parse(String(at ?? "")) || 0;

/** The list as table rows, newest update first. `unread` = the answer holds no list we know. */
export function ticketList(data: unknown, categories: Choice[]) {
  const own = get(data, "tickets");
  const list = Array.isArray(own) ? own.filter(isObj) : extractRows(data);
  const rows: Row[] = list
    .map((t) => ({
      number: str(pick(t, NUMBER)) ?? "",
      subject: str(pick(t, SUBJECT)) ?? "",
      customer: str(pick(t, CUSTOMER_NAME)) ?? str(pick(t, CUSTOMER_MOBILE)) ?? "",
      category: categoryName(t, categories),
      priority: words(pick(t, PRIORITY)),
      status: str(pick(t, STATUS)) ?? "",
      assigned: [words(pick(t, TEAM)), assigneeOf(t)].filter(Boolean).join(" · "),
      marks: marksOf(t).join(", "),
      updatedAt: str(pick(t, UPDATED)) ?? str(pick(t, CREATED)),
    }))
    .sort((a, b) => time(b.updatedAt) - time(a.updatedAt));
  const unread = data !== null && !Array.isArray(data) && !Array.isArray(own) && !["items", "data", "results", "rows"].some((k) => Array.isArray(get(data, k)));
  return { rows, unread };
}

/** Whatever counts the summary returns, in words: { open: 3, byPriority: { high: 1 } } -> "Open 3", "By priority: high 1". */
export function summaryCounts(data: unknown, prefix = ""): { label: string; count: number }[] {
  if (!isObj(data)) return [];
  return Object.entries(data).flatMap(([key, value]) => {
    const label = prefix ? `${prefix}: ${labelFromKey(key).toLowerCase()}` : labelFromKey(key);
    if (typeof value === "number") return [{ label, count: value }];
    if (Array.isArray(value))
      return value.flatMap((item) => {
        const name = str(pick(item, ["status", "priority", "team", "category", "key", "name", "label"]));
        const count = num(pick(item, ["count", "total", "_count"]));
        return name && count !== null ? [{ label: `${label}: ${labelFromKey(name).toLowerCase()}`, count }] : [];
      });
    return summaryCounts(value, label);
  });
}

export type TicketMessage = { body: string; at: string | null; internal: boolean; from: string };

function messagesOf(data: unknown, t: unknown): TicketMessage[] {
  const list = [t, data].flatMap((o) => MESSAGES.map((k) => get(o, k))).find(Array.isArray) ?? [];
  const messages = list.flatMap((m) => {
    const body = str(pick(m, BODY));
    if (!body) return [];
    const internal =
      get(m, "internal") === true || get(m, "isInternal") === true || get(m, "isInternalNote") === true ||
      ["visibility", "type", "kind"].some((k) => /internal|private|^note$/i.test(str(get(m, k)) ?? ""));
    const staff = pick(m, STAFF);
    const who = str(pick(m, SENDER)) ?? "";
    const side = typeof staff === "boolean" ? (staff ? "Staff" : "Customer") : /customer|passenger|^user$/i.test(who) ? "Customer" : who ? "Staff" : "";
    return [{ body, at: str(pick(m, SENT)), internal, from: [side, str(pick(m, AUTHOR))].filter(Boolean).join(" · ") }];
  });
  messages.sort((a, b) => time(a.at) - time(b.at));
  // Some APIs keep the first message on the ticket itself.
  const description = str(get(t, "description"));
  if (description && !messages.some((m) => m.body === description)) messages.unshift({ body: description, at: str(pick(t, CREATED)), internal: false, from: "Description" });
  return messages;
}

/** One ticket for its page. */
export function ticketRecord(data: unknown, categories: Choice[]) {
  const inner = get(data, "ticket");
  const t = isObj(inner) ? inner : data;
  return {
    number: str(pick(t, NUMBER)),
    subject: str(pick(t, SUBJECT)),
    status: (str(pick(t, STATUS)) ?? "").toLowerCase(),
    priority: words(pick(t, PRIORITY)),
    category: categoryName(t, categories),
    team: words(pick(t, TEAM)),
    assignee: assigneeOf(t),
    bookingReference: str(pick(t, BOOKING)),
    customer: [str(pick(t, CUSTOMER_NAME)), str(pick(t, CUSTOMER_MOBILE))].filter(Boolean).join(" · "),
    marks: marksOf(t),
    responseDueAt: str(pick(t, RESPONSE_DUE)),
    resolutionDueAt: str(pick(t, RESOLUTION_DUE)),
    resolution: str(pick(t, ["resolution"])),
    createdAt: str(pick(t, CREATED)),
    messages: messagesOf(data, t),
  };
}

/** The number of a ticket that was just created. */
export const ticketNumber = (data: unknown) => str(pick(data, [...NUMBER, ...NUMBER.map((k) => `ticket.${k}`), ...NUMBER.map((k) => `data.${k}`)]));

export function newTicketFields(categories: Choice[]): FieldSpec[] {
  return [
    { name: "category", label: "Category", type: "select", required: true, options: categories },
    { name: "priority", label: "Priority", type: "select", options: PRIORITIES, defaultValue: "medium" },
    { name: "subject", label: "Subject", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "bookingReference", label: "Booking reference", type: "text", hint: "Or enter the customer's mobile." },
    { name: "customerMobile", label: "Customer mobile", type: "text", hint: "Only if there is no booking, e.g. +919876543210." },
  ];
}

/** A ticket is about a booking or, without one, a customer. */
export function newTicketBody(values: Row): Row {
  const booking = str(values.bookingReference);
  const mobile = str(values.customerMobile)?.replace(/\s/g, "");
  if (!booking && !mobile) throw new ApiError(400, "Enter a booking reference or the customer's mobile.");
  if (booking && mobile) throw new ApiError(400, "Enter a booking reference or a mobile, not both.");
  return { ...values, ...(mobile ? { customerMobile: mobile } : {}) };
}

export type TicketActionKey = "priority" | "status" | "assign" | "me" | "unassign" | "resolve" | "close" | "reopen" | "escalate";

const OPEN = ["open", "in_progress", "waiting_on_customer"];
const WORKING: TicketActionKey[] = ["priority", "status", "assign", "me", "unassign", "resolve", "close", "escalate"];
const BY_STATUS: Record<string, TicketActionKey[]> = {
  ...Object.fromEntries(OPEN.map((s) => [s, WORKING])),
  resolved: ["priority", "assign", "me", "unassign", "close", "reopen"],
  closed: ["reopen"],
};

/** What makes sense for the status. An unknown status offers everything and the API decides. */
export const ticketActions = (status: string) => BY_STATUS[status] ?? [...WORKING, "reopen" as const];

/** POST /admin/support/categories. */
export const categoryFields: FieldSpec[] = [
  { name: "key", label: "Key", type: "text", required: true, hint: "e.g. driver_behaviour. It cannot be changed later." },
  { name: "name", label: "Name", type: "text", required: true },
  { name: "sortOrder", label: "Sort order", type: "number" },
];

/** PATCH: name, sortOrder and isActive (a category cannot be deleted, only switched off). */
export const categoryEditFields: FieldSpec[] = [...categoryFields.filter((f) => f.name !== "key"), { name: "isActive", label: "Active", type: "bool", defaultValue: true }];

export const slaFields: FieldSpec[] = [
  { name: "responseMinutes", label: "First reply (minutes)", type: "number", required: true },
  { name: "resolutionMinutes", label: "Resolution (minutes)", type: "number", required: true },
];

export function slaBody(values: Row): Row {
  const [response, resolution] = [Number(values.responseMinutes), Number(values.resolutionMinutes)];
  if (![response, resolution].every((v) => Number.isInteger(v) && v >= 5)) throw new ApiError(400, "Enter whole numbers of 5 or more.");
  if (response > 43200 || resolution > 129600) throw new ApiError(400, "The most allowed is 43200 minutes (30 days) for the first reply and 129600 (90 days) for the resolution.");
  if (resolution < response) throw new ApiError(400, "The resolution time cannot be less than the first reply time.");
  return values;
}

/** NOT CONFIRMED: likely names. */
const SLA_LISTS = ["sla", "policies", "slas", "items", "data", "results", "rows"];
const RESPONSE_MINUTES = ["responseMinutes", "firstResponseMinutes", "response_minutes"];
const RESOLUTION_MINUTES = ["resolutionMinutes", "resolveMinutes", "resolution_minutes"];

/** One row per priority the API returns (`id` is its own value, for the address). A list, or {low: {...}}. */
export function slaList(data: unknown) {
  const list = Array.isArray(data) ? data : SLA_LISTS.map((k) => get(data, k)).find(Array.isArray);
  const keyed = !list && isObj(data) ? Object.entries(data).flatMap(([priority, v]) => (isObj(v) ? [{ priority, ...v }] : [])) : [];
  const rows: Row[] = (list ?? keyed).flatMap((item) => {
    const priority = str(pick(item, PRIORITY));
    return priority
      ? [{ id: priority, priority: words(priority), responseMinutes: num(pick(item, RESPONSE_MINUTES)) ?? "", resolutionMinutes: num(pick(item, RESOLUTION_MINUTES)) ?? "" }]
      : [];
  });
  return { rows, unread: data !== null && rows.length === 0 && !(list && list.length === 0) };
}

export const ENQUIRY_STATUSES = ["new", "in_progress", "resolved", "spam"].map((value) => ({ value, label: pretty(value) }));

/** One message sent from the public contact form. */
export type Enquiry = {
  id: string;
  reference: string;
  type: string;
  fullName: string;
  mobile: string;
  email: string;
  bookingReference: string;
  subject: string;
  message: string;
  hasAttachment: boolean;
  status: string;
  notes: string;
  resolvedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/**
 * GET /admin/enquiries: {items, page, pageSize, total}, newest first. The field names are from the API's source; no real
 * answer has been read yet (NOT CONFIRMED). `unread` = no list, or an item with no id.
 */
export function enquiryList(data: unknown, types: Choice[]) {
  const items = get(data, "items");
  const list = Array.isArray(items) ? items : [];
  const enquiries: Enquiry[] = list.flatMap((e) => {
    const id = str(get(e, "id"));
    if (!id) return [];
    const text = (key: string) => str(get(e, key)) ?? "";
    const type = text("type");
    return [
      {
        id,
        reference: text("reference"),
        type: types.find((t) => t.value === type)?.label ?? (type ? labelFromKey(type) : ""),
        fullName: text("fullName"),
        mobile: text("mobile"),
        email: text("email"),
        bookingReference: text("bookingReference"),
        subject: text("subject"),
        message: text("message"),
        hasAttachment: Boolean(get(e, "attachment")),
        status: text("status"),
        notes: text("notes"),
        resolvedAt: str(get(e, "resolvedAt")),
        createdAt: str(get(e, "createdAt")),
        updatedAt: str(get(e, "updatedAt")),
      },
    ];
  });
  const rows: Row[] = enquiries.map((e) => ({ id: e.id, reference: e.reference, type: e.type, name: e.fullName, subject: e.subject, status: e.status, date: formatWhen(e.createdAt) }));
  const total = num(get(data, "total")) ?? rows.length;
  const pageSize = num(get(data, "pageSize")) || 50;
  return { enquiries, rows, total, pageSize, unread: !Array.isArray(items) || enquiries.length !== list.length };
}

/** PATCH /admin/enquiries/{id}. Notes are always sent, so emptying the box clears them. */
export const enquiryFields: FieldSpec[] = [
  { name: "status", label: "Status", type: "select", required: true, options: ENQUIRY_STATUSES },
  { name: "notes", label: "Internal notes", type: "textarea" },
];

export const enquiryBody = (values: Row): Row => ({ status: values.status, notes: str(values.notes) ?? "" });
