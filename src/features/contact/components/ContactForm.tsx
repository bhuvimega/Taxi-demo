"use client";

import { useId } from "react";
import { focusFirstInvalid } from "@/shared/utils/focus-first-invalid";
import { CircleCheck, Phone, Send } from "lucide-react";
import { useContactForm, useFormOptions } from "@/features/contact";
import { Button, buttonClass } from "@/components/common/Button";
import ErrorState from "@/components/common/ErrorState";
import { FormError } from "@/components/common/FormError";
import LoadingState from "@/components/common/LoadingState";
import { Checkbox, Select, TextArea, TextInput } from "@/components/form";
import { Icon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { errorMessage } from "@/shared/api/api-error";
import MessagesUnavailable from "./MessagesUnavailable";

export default function ContactForm() {
  const uid = useId();
  const options = useFormOptions();
  const { control, register, askBooking, status, reference, notice, submit, reset } = useContactForm();

  if (status === "sent") {
    return (
      <section className="panel p-6 text-center sm:p-8" aria-live="polite">
        <Icon icon={CircleCheck} size={44} className="mx-auto text-brand-text" />
        <h2 className="mt-4 text-lg font-bold">Message sent</h2>
        {reference && (
          <p className="mt-2 text-sm">
            Your reference: <strong className="break-all font-mono">{reference}</strong>
          </p>
        )}
        <p className="mt-2 text-sm text-muted-foreground">
          Thanks for reaching out. Our team will get back to you soon.
        </p>
        <Button onClick={reset} className="mt-6 h-11">
          Send another message
        </Button>
      </section>
    );
  }

  if (options.isPending) return <LoadingState height="h-64" />;
  // After a message that may have gone through, what was typed stays on screen whatever the options do.
  if (status !== "unsure") {
    if (!options.data || options.data.types.length === 0)
      return <ErrorState message={options.isError ? errorMessage(options.error) : "The contact form could not be loaded."} onRetry={() => void options.refetch()} />;
    if (options.data.turnstileRequired) return <MessagesUnavailable />;
  }

  return (
    <form
      onSubmit={submit(focusFirstInvalid)}
      noValidate
      className="panel min-w-0 p-6 sm:p-7"
      aria-labelledby={`${uid}-title`}
    >
      <h2 id={`${uid}-title`} className="text-lg font-bold">
        Send us a message
      </h2>

      <div className="mt-5 space-y-4">
        <TextInput control={control} name="fullName" label="Name" autoComplete="name" placeholder="Your name" maxLength={150} />
        <TextInput control={control} name="mobile" label="Mobile" type="tel" autoComplete="tel" placeholder="9876543210" maxLength={24} />
        <TextInput control={control} name="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={255} />
        <Select control={control} name="type" label="Enquiry type" placeholder="Choose a type" placeholderDisabled options={options.data?.types ?? []} />
        {askBooking && <TextInput control={control} name="bookingReference" label="Booking reference" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} />}
        <TextInput control={control} name="subject" label="Subject" maxLength={200} />
        <TextArea control={control} name="message" label="Message" rows={5} maxLength={5000} placeholder="How can we help?" />
        <Checkbox control={control} name="consent" label="I agree that GoCabxi may contact me about this message." />

        {/* Honeypot: hidden from people and screen readers, bots tend to fill it. */}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label>
            Fax number
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              {...register("faxNumber")}
            />
          </label>
        </div>
      </div>

      <FormError className="mt-4">{notice}</FormError>

      {status === "unsure" ? (
        <div role="alert" className="mt-4 rounded-xl bg-muted p-4 text-sm">
          <p>We could not confirm this, but your message may have been sent. Please call us before sending it again.</p>
          <a href={siteConfig.phone.href} className={buttonClass({ className: "mt-3 h-11" })}>
            <Icon icon={Phone} />
            {siteConfig.phone.label}
          </a>
        </div>
      ) : (
        <Button
          type="submit"
          disabled={status === "sending"}
          className="mt-6 h-11 disabled:opacity-70"
        >
          {status === "sending" ? "Sending…" : "Send message"}
          <Icon icon={Send} />
        </Button>
      )}
    </form>
  );
}
