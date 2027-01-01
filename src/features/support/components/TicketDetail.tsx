"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { hold, useCloseTicket, useHeld, useSendMessage, useTicket, useTicketCategories } from "../hooks/use-support";
import { isOpen, statusTone, ticketStatus } from "../utils/read-ticket";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { isUnsure } from "@/features/bookings/utils/reschedule";
import { Button, ButtonLink } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import ErrorState from "@/components/common/ErrorState";
import { FormError } from "@/components/common/FormError";
import LoadingState from "@/components/common/LoadingState";
import { TextArea } from "@/components/form";
import { errorMessage } from "@/shared/api/api-error";
import { formatWhen } from "@/shared/utils/format-date";

const FROM = { you: "You", support: "GoCabxi support" };

/** One ticket: its details, the messages, a reply box and Close (with a confirmation). */
export default function TicketDetail({ number }: { number: string }) {
  const q = useTicket(number);
  const categories = useTicketCategories();
  const send = useSendMessage(number);
  const close = useCloseTicket(number);
  const held = useHeld(number);
  const { control, handleSubmit, reset } = useForm({ defaultValues: { body: "" } });
  const reply = useWatch({ control, name: "body" });
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState("");

  /** A refusal shows the API's message. No answer or a server error: no second try until the list is checked. */
  const failed = (e: unknown) => {
    if (isUnsure(e)) return hold(number);
    setNotice(errorMessage(e));
    void q.refetch();
  };

  const submit = handleSubmit(async (values) => {
    const body = values.body.trim();
    if (!body) return;
    setNotice("");
    try {
      await send.mutateAsync(body);
      reset();
    } catch (e) {
      failed(e);
    }
  });

  const confirmClose = async () => {
    setNotice("");
    try {
      await close.mutateAsync();
    } catch (e) {
      failed(e);
    }
    setConfirming(false);
  };

  const back = (
    <ButtonLink href="/customer/support" variant="light" size="none" className="h-11 rounded-xl bg-muted px-5 text-sm text-foreground hover:bg-border">
      Open Support list
    </ButtonLink>
  );

  if (q.isPending) return <LoadingState />;
  if (q.isError && !q.data)
    return (
      <div className="space-y-3">
        {back}
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      </div>
    );

  const t = q.data;
  const category = categories.data?.find((c) => c.key === t.category)?.name ?? t.category;

  return (
    <div className="space-y-4">
      {back}
      <header className="panel space-y-2 p-5 max-md:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 break-words font-mono text-xs text-muted-foreground">{t.number ?? number}</p>
          <Chip tone={statusTone(t.status)} className="shrink-0">{ticketStatus(t.status)}</Chip>
        </div>
        <h1 className="break-words text-xl font-extrabold [overflow-wrap:anywhere]">{t.subject ?? "-"}</h1>
        <p className="text-sm text-muted-foreground">Category: {category ?? "-"}</p>
        {t.bookingReference && (
          <p className="text-sm text-muted-foreground">
            Related trip:{" "}
            <Link href={`/customer/live-trips/${encodeURIComponent(t.bookingReference)}`} className="link-body inline-flex min-h-11 items-center font-semibold">
              {t.bookingReference}
            </Link>
          </p>
        )}
      </header>

      <ul className="space-y-3" aria-label="Messages">
        {t.messages.map((m, i) => (
          <li key={i} className={`panel max-w-[85%] p-3 max-md:shadow-sm ${m.from === "you" ? "ml-auto bg-brand-light" : ""}`}>
            <p className="text-xs text-muted-foreground">{[m.from && FROM[m.from], formatWhen(m.at)].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{m.body}</p>
          </li>
        ))}
      </ul>

      <FormError>{notice}</FormError>
      {held ? (
        <FormError>We could not confirm that it went through. Open the Support list and check this ticket before trying again.</FormError>
      ) : (
        t.status !== "closed" && (
          <form onSubmit={submit} className="panel space-y-3 p-4 max-md:shadow-sm">
            <TextArea control={control} name="body" label="Reply" rows={3} />
            <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
              <Button type="submit" size="none" className="h-11 w-full rounded-xl px-6 sm:w-auto" disabled={!reply.trim() || close.isPending} loading={send.isPending} loadingText="Sending...">
                Send
              </Button>
              {isOpen(t.status) && (
                <Button size="none" variant="light" className="h-11 w-full rounded-xl bg-muted px-6 text-destructive hover:bg-border sm:w-auto" disabled={send.isPending} onClick={() => setConfirming(true)}>
                  Close ticket
                </Button>
              )}
            </div>
          </form>
        )
      )}

      {confirming && (
        <AdminModal title="Close this ticket?" onClose={() => !close.isPending && setConfirming(false)}>
          <p className="text-sm">Close it if your problem is solved.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
            <Button size="none" variant="light" className="h-11 w-full rounded-xl bg-destructive px-6 text-background hover:bg-destructive/90 sm:w-auto" loading={close.isPending} loadingText="Closing..." onClick={() => void confirmClose()}>
              Yes, close ticket
            </Button>
            <Button size="none" variant="light" className="h-11 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-border sm:w-auto" disabled={close.isPending} onClick={() => setConfirming(false)}>
              Keep it open
            </Button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}
