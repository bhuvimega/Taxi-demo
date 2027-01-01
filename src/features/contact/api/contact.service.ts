// BROWSER service for the contact form. Public calls: no login needed.
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";
import type { ContactFormValues } from "../schemas/contact.schema";

/** The booking reference is left out unless the enquiry type needs it. */
export type ContactInput = Omit<ContactFormValues, "bookingReference"> & { bookingReference?: string };

export const getFormOptions = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.forms.options, { scope: "none", signal });

export const sendContactMessage = (input: ContactInput) =>
  gocabxi.post<unknown>(GOCABXI_API.forms.contact, input, { scope: "none" });
