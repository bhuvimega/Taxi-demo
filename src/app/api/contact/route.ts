import { NextResponse } from "next/server";
import { contactEmail } from "@/config/env";
import { validateContactMessage, type ContactMessage } from "@/features/contact/utils/contact";

/**
 * Receives the contact form. The browser already validated the fields, but the
 * server checks again — never trust the browser alone.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const data = body as Record<string, unknown>;

  // Honeypot: real visitors never see or fill this field, bots usually do.
  // Pretend it worked so the bot doesn't learn anything.
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const values = {
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    message: String(data.message ?? ""),
  };

  const errors = validateContactMessage(values);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  // "ok" is answered only when the email service has accepted the message.
  if (!(await sendEmail(values))) {
    return NextResponse.json({ ok: false, error: "Your message could not be sent. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}

/** Emails one message with Resend. false = not sent. The log never holds the key or the message. */
async function sendEmail(values: ContactMessage) {
  const { apiKey, to, from } = contactEmail;
  if (!apiKey || !to || !from) {
    console.error("[contact] not sent: RESEND_API_KEY, CONTACT_TO_EMAIL or CONTACT_FROM_EMAIL is not set");
    return false;
  }

  const name = values.name.trim().replace(/\s+/g, " ");
  const email = values.email.trim();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `GoCabxi website message from ${name}`,
        // Plain text, so nothing a visitor types is read as HTML.
        text: `Name: ${name}\nEmail: ${email}\n\n${values.message.trim()}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("[contact] not sent, status", res.status);
    return res.ok;
  } catch {
    console.error("[contact] not sent: the email service could not be reached");
    return false;
  }
}