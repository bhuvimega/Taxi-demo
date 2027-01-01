"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { supportMutations, supportQueries } from "../api/support.queries";

export const useTickets = () => useQuery(supportQueries.tickets());
export const useTicket = (number: string) => useQuery(supportQueries.ticket(number));
export const useTicketCategories = () => useQuery(supportQueries.categories());
export const useCreateTicket = () => useMutation(supportMutations.create());
export const useSendMessage = (number: string) => useMutation(supportMutations.send(number));
export const useCloseTicket = (number: string) => useMutation(supportMutations.close(number));

/**
 * What may or may not have gone through ("new", or a ticket number). No second try is offered for it until the
 * customer has opened the Support list and seen what is there, so a ticket or message is not made twice.
 */
const useHeldStore = create<{ held: string[] }>()(() => ({ held: [] }));

export const useHeld = (key: string) => useHeldStore((s) => s.held.includes(key));
export const hold = (key: string) => useHeldStore.setState((s) => ({ held: [...s.held, key] }));
export const releaseHeld = () => useHeldStore.setState({ held: [] });
