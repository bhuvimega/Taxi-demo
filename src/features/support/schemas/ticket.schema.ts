import { z } from "zod";

export const ticketSchema = z.object({
  category: z.string().min(1, "Choose a category."),
  subject: z.string().trim().min(1, "Enter a subject."),
  description: z.string().trim().min(1, "Describe the problem."),
  bookingReference: z.string(),
});
export type TicketValues = z.infer<typeof ticketSchema>;

/** Form values -> request body. No related trip = no bookingReference. */
export const toTicketInput = (v: TicketValues) => ({
  category: v.category,
  subject: v.subject,
  description: v.description,
  ...(v.bookingReference ? { bookingReference: v.bookingReference } : {}),
});
export type NewTicketInput = ReturnType<typeof toTicketInput>;
