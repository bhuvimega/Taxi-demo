// BROWSER service: the support ticket endpoints, called with the customer's token.
// Returns the API's raw answers. Hooks shape them for screens (see support.queries.ts).
import { gocabxi } from "@/shared/api/gocabxi-client";
import { GOCABXI_API } from "@/shared/endpoints";
import type { NewTicketInput } from "../schemas/ticket.schema";

const E = GOCABXI_API.support;

export const listCategories = (signal?: AbortSignal) => gocabxi.get<unknown>(E.categories, { signal });

export const listTickets = (signal?: AbortSignal) => gocabxi.get<unknown>(E.tickets, { signal });

export const getTicket = (number: string, signal?: AbortSignal) => gocabxi.get<unknown>(E.ticket(number), { signal });

export const createTicket = (input: NewTicketInput) => gocabxi.post<unknown>(E.tickets, input);

export const sendMessage = (number: string, body: string) => gocabxi.post<unknown>(E.messages(number), { body });

export const closeTicket = (number: string) => gocabxi.post<unknown>(E.close(number));
