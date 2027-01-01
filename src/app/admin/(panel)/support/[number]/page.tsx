"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { use, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminError, AdminLoading } from "@/features/admin/components/AdminState";
import { RefreshNotice } from "@/features/admin/components/RefreshNotice";
import { statusTone } from "@/features/admin/components/DataTable";
import { isUnsure, SettlementAction } from "@/features/admin/components/SettlementAction";
import { useAdminSave, useAdminTicket } from "@/features/admin";
import { PRIORITIES, TEAMS, ticketActions, type TicketActionKey } from "@/features/admin/utils/support";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { pretty } from "@/features/admin/utils/rows";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { FormError } from "@/components/common/FormError";
import { Checkbox, TextArea } from "@/components/form";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";
import { formatWhen } from "@/shared/utils/format-date";

// Filled buttons only; the colours match RecordActions.
const LOOKS = {
  go: "bg-brand-dark text-white hover:bg-brand-hover",
  neutral: "bg-muted text-foreground hover:bg-muted/70",
  stop: "bg-destructive text-background hover:bg-destructive/90",
};

type Action = {
  key: TicketActionKey;
  label: string;
  tone: keyof typeof LOOKS;
  /** Nothing = sent as soon as the button is pressed. */
  spec?: FieldSpec[];
  /** Asked before sending. */
  question?: string;
  done: string;
};

const reason: FieldSpec = { name: "reason", label: "Reason", type: "textarea", required: true };

const ACTIONS: Action[] = [
  { key: "priority", label: "Set priority", tone: "neutral", spec: [{ name: "priority", label: "Priority", type: "select", required: true, options: PRIORITIES }], done: "Priority saved." },
  { key: "status", label: "Set status", tone: "neutral", spec: [{ name: "status", label: "Status", type: "select", required: true, options: [{ value: "in_progress", label: "In progress" }, { value: "waiting_on_customer", label: "Waiting on customer" }] }], done: "Status saved." },
  { key: "assign", label: "Assign team", tone: "neutral", spec: [{ name: "team", label: "Team", type: "select", required: true, options: TEAMS }], done: "Team assigned." },
  { key: "me", label: "Assign to me", tone: "neutral", done: "Assigned to you." },
  { key: "unassign", label: "Unassign", tone: "neutral", done: "Unassigned." },
  { key: "resolve", label: "Resolve", tone: "go", spec: [{ name: "resolution", label: "Resolution", type: "textarea", required: true }], question: "Resolve this ticket?", done: "Ticket resolved." },
  {
    key: "close",
    label: "Close",
    tone: "stop",
    spec: [
      { name: "reason", label: "Reason", type: "select", required: true, options: ["resolved", "duplicate", "no_response", "invalid", "other"].map((value) => ({ value, label: pretty(value) })) },
      { name: "note", label: "Note (optional)", type: "textarea" },
    ],
    question: "Close this ticket?",
    done: "Ticket closed.",
  },
  { key: "reopen", label: "Reopen", tone: "go", spec: [reason], question: "Reopen this ticket?", done: "Ticket reopened." },
  { key: "escalate", label: "Escalate", tone: "stop", spec: [reason], question: "Escalate this ticket?", done: "Ticket escalated." },
];

export default function Page({ params }: { params: Promise<{ number: string }> }) {
  const number = decodeURIComponent(use(params).number);
  const { data, ticket: t, loading, error, reload, refresh } = useAdminTicket(number);
  const save = useAdminSave();
  const [acting, setActing] = useState<Action | null>(null);
  const [held, setHeld] = useState(false); // a change may have gone through: nothing more until refreshed
  const [done, setDone] = useState("");
  const [notice, setNotice] = useState("");
  const { control, handleSubmit, reset } = useForm({ defaultValues: { body: "", internal: false } });
  const [reply, internal] = useWatch({ control, name: ["body", "internal"] });
  const actions = ACTIONS.filter((a) => ticketActions(t.status).includes(a.key));

  /** The request each action makes. */
  const requestFor = (key: TicketActionKey) =>
    key === "priority" || key === "status"
      ? { method: "PATCH" as const, path: GOCABXI_API.admin.ticket(number) }
      : { method: "POST" as const, path: GOCABXI_API.admin.ticketAction(number, key === "me" || key === "unassign" ? "assign" : key) };

  /** A refusal shows the API's message and reloads the ticket. No answer or a server error: no second try until refreshed. */
  const send = async (request: { method: "POST" | "PATCH"; path: string; body: unknown }, success: string) => {
    setNotice("");
    setDone("");
    try {
      await save.mutateAsync(request);
      setDone(success);
      return true;
    } catch (e) {
      if (isApiError(e) && isUnsure(e)) setHeld(true);
      else {
        setNotice(errorMessage(e));
        void refresh().catch(() => null);
      }
      return false;
    }
  };

  const sendReply = handleSubmit(async (values) => {
    const body = values.body.trim();
    if (!body || save.isPending) return;
    const request = { method: "POST" as const, path: GOCABXI_API.admin.ticketAction(number, "messages"), body: { body, internal: values.internal } };
    if (await send(request, values.internal ? "Internal note added." : "Reply sent.")) reset();
  });

  const press = (a: Action) => {
    setNotice("");
    setDone("");
    if (a.spec) return setActing(a);
    void send({ ...requestFor(a.key), body: { userId: a.key === "me" ? "me" : null } }, a.done);
  };

  const details = [
    ["Priority", t.priority],
    ["Category", t.category],
    ["Team", t.team],
    ["Assignee", t.assignee],
    ["Customer", t.customer],
    ["Raised", t.createdAt && formatWhen(t.createdAt)],
    ["Reply due", t.responseDueAt && formatWhen(t.responseDueAt)],
    ["Resolution due", t.resolutionDueAt && formatWhen(t.resolutionDueAt)],
    ["Resolution", t.resolution],
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.subject ?? number}
        description={t.subject ? (t.number ?? number) : undefined}
        back={
          <Link href="/admin/support" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> All tickets
          </Link>
        }
      />

      {held && <RefreshNotice message="The change may have been made. Refresh the ticket and check before trying again." label="Refresh ticket" refresh={refresh} onRefreshed={() => setHeld(false)} />}
      {done && (
        <p role="status" className="rounded-xl bg-brand-light px-3 py-2 text-sm font-semibold text-brand-text">
          {done}
        </p>
      )}
      <FormError>{notice}</FormError>

      {loading || (error && !data) ? (
        <div className="panel p-4 sm:p-6">
          {loading ? <AdminLoading /> : <AdminError message={error} onRetry={reload} />}
        </div>
      ) : (
        <>
          <div className="panel min-w-0 space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap gap-2">
              <Chip tone={statusTone(t.status)}>{t.status ? pretty(t.status) : "-"}</Chip>
              {t.marks.map((m) => (
                <Chip key={m} tone="danger">{m}</Chip>
              ))}
            </div>
            <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              {details.filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="break-words font-medium [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
              {t.bookingReference && (
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">Booking</dt>
                  <dd>
                    <Link href={`/admin/bookings/${encodeURIComponent(t.bookingReference)}`} className="link-body inline-flex min-h-11 items-center font-semibold">
                      {t.bookingReference}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <section className="panel min-w-0 p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Messages</h2>
            {t.messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No messages.</p>
            ) : (
              <ul className="space-y-3">
                {t.messages.map((m, i) => (
                  <li key={i} className={`rounded-xl p-3 ${m.internal ? "bg-highlight/15" : "bg-muted/50"}`}>
                    {m.internal && <p className="text-xs font-bold">Internal note (not shown to the customer)</p>}
                    <p className="text-xs text-muted-foreground">{[m.from, formatWhen(m.at)].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{m.body}</p>
                  </li>
                ))}
              </ul>
            )}

            {!held && (
              <form onSubmit={sendReply} noValidate className="mt-4 space-y-3">
                <TextArea control={control} name="body" label={internal ? "Internal note" : "Reply to the customer"} rows={3} />
                <div className="[&_label]:min-h-11 [&_label]:items-center">
                  <Checkbox control={control} name="internal" label="Internal note" />
                </div>
                <Button type="submit" size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={!reply.trim() || save.isPending}>
                  {save.isPending ? "Sending..." : internal ? "Add internal note" : "Send reply"}
                </Button>
              </form>
            )}
          </section>

          {!held && (
            <div className="panel p-4 sm:p-6">
              <h2 className="mb-1 font-semibold">Actions</h2>
              <p className="mb-4 text-sm text-muted-foreground">The API decides which moves are allowed and will explain if one is refused.</p>
              <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                {actions.map((a) => (
                  <Button key={a.key} variant="light" size="none" className={`h-11 rounded-xl px-5 ${LOOKS[a.tone]}`} disabled={save.isPending} onClick={() => press(a)}>
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {acting && (
        <SettlementAction
          key={acting.key}
          title={`${acting.label}: ${t.number ?? number}`}
          spec={acting.spec ?? null}
          {...requestFor(acting.key)}
          direct={!acting.question}
          summary={(body) => (
            <>
              <p>{acting.question}</p>
              {Object.values(body).map((value, i) => (
                <p key={i} className="whitespace-pre-wrap font-semibold">{pretty(String(value))}</p>
              ))}
            </>
          )}
          confirmLabel={acting.question ? `Confirm ${acting.label.toLowerCase()}` : "Save"}
          onClose={() => setActing(null)}
          onDone={() => {
            setDone(acting.done);
            setActing(null);
          }}
          onRefused={() => void refresh().catch(() => null)}
          onUnsure={() => {
            setHeld(true);
            setActing(null);
          }}
        />
      )}
    </div>
  );
}
