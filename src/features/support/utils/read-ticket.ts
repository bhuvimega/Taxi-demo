// features/support/utils/read-ticket.ts: reads the support answers.
// The API docs do not describe them, so every field name below is NOT CONFIRMED.
import { get, isObj, pick, str } from "@/shared/utils/pick";
import { labelFromKey } from "@/shared/utils/format-text";
import type { ChipTone } from "@/components/common/Chip";

/** NOT CONFIRMED: likely names. */
const NUMBER = ["number", "ticketNumber", "reference"];
const SUBJECT = ["subject", "title"];
const STATUS = ["status"];
const UPDATED = ["updatedAt", "lastMessageAt", "lastActivityAt", "updated_at"];
const CREATED = ["createdAt", "raisedAt", "created_at"];
const CATEGORY = ["category.name", "categoryName", "category.key", "category"];
const BOOKING = ["bookingReference", "booking.reference", "booking"];
const MESSAGES = ["messages", "thread", "replies", "comments"];
const BODY = ["body", "message", "text", "content"];
const SENT = ["createdAt", "sentAt", "at", "created_at"];
const SENDER = ["authorType", "senderType", "author.type", "sender.type", "author.role", "sender.role", "authorRole", "from"];
const STAFF = ["fromStaff", "isStaff", "fromSupport"];

export type Category = { key: string; name: string };
export type TicketSummary = { number: string | null; subject: string | null; status: string | null; updatedAt: string | null };
export type Message = { body: string; at: string | null; from: "you" | "support" | null };
export type Ticket = TicketSummary & { category: string | null; bookingReference: string | null; messages: Message[] };

const list = (data: unknown, names: string[]) => {
  if (Array.isArray(data)) return data;
  const found = names.map((k) => get(data, k)).find(Array.isArray);
  return (found ?? []) as unknown[];
};

export function readCategories(data: unknown): Category[] {
  return list(data, ["categories", "items", "data", "results"]).flatMap((c) => {
    const key = str(pick(c, ["key"]));
    return key ? [{ key, name: str(pick(c, ["name", "title", "label"])) ?? labelFromKey(key) }] : [];
  });
}

function summary(t: unknown): TicketSummary {
  return {
    number: str(pick(t, NUMBER)),
    subject: str(pick(t, SUBJECT)),
    status: str(pick(t, STATUS)),
    updatedAt: str(pick(t, UPDATED)) ?? str(pick(t, CREATED)),
  };
}

const time = (at: string | null) => Date.parse(at ?? "") || 0;

export const readTickets = (data: unknown) =>
  list(data, ["tickets", "items", "data", "results"])
    .map(summary)
    .sort((a, b) => time(b.updatedAt) - time(a.updatedAt));

/** A note the team wrote for itself. It is never shown to the customer. */
const isInternal = (m: unknown) =>
  get(m, "internal") === true || get(m, "isInternal") === true || get(m, "isInternalNote") === true ||
  ["visibility", "type", "kind"].some((k) => /internal|private|^note$/i.test(str(get(m, k)) ?? ""));

/** Who wrote it. No name or id of a staff member is ever read. */
function sender(m: unknown): Message["from"] {
  const staff = pick(m, STAFF);
  if (typeof staff === "boolean") return staff ? "support" : "you";
  const who = str(pick(m, SENDER)) ?? "";
  if (/customer|passenger|^user$/i.test(who)) return "you";
  return /staff|support|agent|admin|operat|system|team/i.test(who) ? "support" : null;
}

export function readTicket(data: unknown): Ticket {
  const t = isObj(get(data, "ticket")) ? get(data, "ticket") : data;
  const raw = list(get(t, "messages") ? t : data, MESSAGES);
  const messages = raw
    .filter((m) => !isInternal(m))
    .flatMap((m) => {
      const body = str(pick(m, BODY));
      return body ? [{ body, at: str(pick(m, SENT)), from: sender(m) }] : [];
    })
    .sort((a, b) => time(a.at) - time(b.at));
  // Some APIs keep the first message on the ticket itself.
  const description = str(get(t, "description"));
  if (description && !messages.some((m) => m.body === description)) messages.unshift({ body: description, at: str(pick(t, CREATED)), from: "you" });
  return {
    ...summary(t),
    category: str(pick(t, CATEGORY)),
    bookingReference: str(pick(t, BOOKING)),
    messages,
  };
}

export const ticketStatus = (s: string | null) => (s ? labelFromKey(s) : "-");
export const statusTone = (s: string | null): ChipTone => (s === "closed" || s === "resolved" ? "muted" : s === "waiting_on_customer" ? "highlight" : "soft");
/** The customer can still close it. */
export const isOpen = (s: string | null) => s !== null && !["resolved", "closed"].includes(s);
