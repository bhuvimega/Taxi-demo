"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { contactMutations, contactQueries } from "../api/contact.queries";

export const useFormOptions = () => useQuery(contactQueries.options());
export const useSendContactMessage = () => useMutation(contactMutations.send());
