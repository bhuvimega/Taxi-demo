"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState, type BaseSyntheticEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { isUnsure } from "@/features/bookings/utils/reschedule";
import { isApiError } from "@/shared/api/api-error";
import { get, str } from "@/shared/utils/pick";
import { contactFormSchema, needsBooking, type ContactFormValues } from "../schemas/contact.schema";
import { useSendContactMessage } from "./use-contact";

export type SendStatus = "idle" | "sending" | "sent" | "unsure";

const EMPTY: ContactFormValues = { fullName: "", mobile: "", email: "", type: "", bookingReference: "", subject: "", message: "", consent: false, faxNumber: "" };

/** A message may have been sent: no second Send until the page is reloaded (this lasts until then). */
let maybeSent = false;

const MESSAGES: Record<string, string> = {
  FORM_DAILY_LIMIT: "This email has reached today's limit of 5 messages. Please try again tomorrow, or call us.",
  TOO_MANY_REQUESTS: "Too many messages in a short time. Please wait a minute and try again.",
  SECURITY_CHECK_FAILED: "We could not send your message because a security check failed. Please reload the page and try again, or call us.",
  BOOKING_REFERENCE_REQUIRED: "Enter the booking reference for this enquiry.",
};

/**
 * The public contact form (react-hook-form + zod): fields, checks, the honeypot and the send status.
 * `onInvalid` runs when a field needs fixing (to focus it).
 */
export function useContactForm() {
  const [status, setStatus] = useState<SendStatus>(() => (maybeSent ? "unsure" : "idle"));
  const [reference, setReference] = useState("");
  const [notice, setNotice] = useState("");
  const sending = useRef(false); // set at once, so a double press sends one request
  const send = useSendContactMessage();
  const form = useForm<ContactFormValues>({ resolver: zodResolver(contactFormSchema), defaultValues: EMPTY });
  const type = useWatch({ control: form.control, name: "type" });

  const submit = (onInvalid: (event?: BaseSyntheticEvent) => void) =>
    form.handleSubmit(async ({ bookingReference, ...values }, event) => {
      if (sending.current || maybeSent) return;
      sending.current = true;
      setStatus("sending");
      setNotice("");
      try {
        const data = await send.mutateAsync(needsBooking(values.type) ? { ...values, bookingReference } : values);
        setReference(str(get(data, "reference")) ?? "");
        setStatus("sent");
      } catch (err) {
        if (isUnsure(err)) {
          maybeSent = true;
          setStatus("unsure");
          return;
        }
        setStatus("idle");
        const code = isApiError(err) ? (str(get(err.data, "code")) ?? "") : "";
        const message = MESSAGES[code] ?? (isApiError(err) && err.status === 429 ? MESSAGES.TOO_MANY_REQUESTS : "Please check the details you entered and try again.");
        if (code === "BOOKING_REFERENCE_REQUIRED" && needsBooking(values.type)) {
          form.setError("bookingReference", { type: "server", message });
          onInvalid(event);
        } else setNotice(message);
      } finally {
        sending.current = false;
      }
    }, (_errors, event) => onInvalid(event));

  const reset = () => {
    form.reset(EMPTY);
    setNotice("");
    setStatus("idle");
  };

  return {
    control: form.control,
    /** Only for the hidden honeypot box. */
    register: form.register,
    askBooking: needsBooking(type),
    status,
    reference,
    notice,
    submit,
    reset,
  };
}
