import { z } from "zod";
import { PATTERNS } from "@/config/validation";

/** The enquiry types that are about a booking, so they need its reference. */
export const BOOKING_TYPES = ["booking_support", "cancellation", "refund", "payment"];

export const needsBooking = (type: string) => BOOKING_TYPES.includes(type);

/** 10 digits (the API adds +91), or + and the country code: 10 to 20 characters. */
const MOBILE = /^(\d{10}|\+\d{9,19})$/;

/** POST /forms/contact, with the API's limits. `faxNumber` is the hidden honeypot: real visitors leave it empty. */
export const contactFormSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your name").max(150, "Name is too long"),
    mobile: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().min(1, "Please enter your mobile number").regex(MOBILE, "Enter a 10-digit mobile number, or + and the country code")),
    email: z
      .string()
      .trim()
      .min(1, "Please enter your email")
      .refine((v) => PATTERNS.email.test(v) && v.length <= 255, "Please enter a valid email"),
    type: z.string().min(1, "Please choose an enquiry type"),
    bookingReference: z.string().trim(),
    subject: z.string().trim().min(1, "Please enter a subject").max(200, "Subject is too long"),
    message: z
      .string()
      .trim()
      .min(10, "Please write at least 10 characters")
      .max(5000, "Message is too long (5000 characters max)"),
    consent: z.boolean().refine((v) => v, "Please tick the box so we can contact you"),
    faxNumber: z.string(),
  })
  // `when` runs this together with the other fields' checks, not only after they all pass.
  .refine((v) => !needsBooking(v.type) || /^[A-Za-z0-9-]{4,20}$/.test(v.bookingReference), {
    path: ["bookingReference"],
    error: "Enter your booking reference (4 to 20 letters, digits or hyphens)",
    when: () => true,
  });
export type ContactFormValues = z.infer<typeof contactFormSchema>;
