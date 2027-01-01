// Every support query and mutation, defined once.
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { readCategories, readTicket, readTickets } from "../utils/read-ticket";
import type { NewTicketInput } from "../schemas/ticket.schema";
import { closeTicket, createTicket, getTicket, listCategories, listTickets, sendMessage } from "./support.service";

export const supportQueries = {
  categories: () =>
    queryOptions({
      queryKey: queryKeys.support.categories(),
      queryFn: ({ signal }) => listCategories(signal),
      select: readCategories,
    }),

  /** The customer's tickets, newest first. Asked again on every visit, because support may have answered. */
  tickets: () =>
    queryOptions({
      queryKey: queryKeys.support.tickets(),
      queryFn: ({ signal }) => listTickets(signal),
      select: readTickets,
      staleTime: 0,
    }),

  ticket: (number: string) =>
    queryOptions({
      queryKey: queryKeys.support.ticket(number),
      queryFn: ({ signal }) => getTicket(number, signal),
      select: readTicket,
      staleTime: 0,
    }),
};

export const supportMutations = {
  create: () =>
    mutationOptions({
      mutationFn: (input: NewTicketInput) => createTicket(input),
      meta: { invalidates: [queryKeys.support.tickets()] },
    }),

  send: (number: string) =>
    mutationOptions({
      mutationFn: (body: string) => sendMessage(number, body),
      meta: { invalidates: [queryKeys.support.tickets(), queryKeys.support.ticket(number)] },
    }),

  close: (number: string) =>
    mutationOptions({
      mutationFn: () => closeTicket(number),
      meta: { invalidates: [queryKeys.support.tickets(), queryKeys.support.ticket(number)] },
    }),
};
