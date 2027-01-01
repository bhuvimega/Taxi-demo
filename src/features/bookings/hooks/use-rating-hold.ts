"use client";

import { create } from "zustand";

/** Trips whose rating may or may not have been saved. No second try until the customer has checked it. */
const useHeldStore = create<{ held: string[] }>()(() => ({ held: [] }));

export const useHeld = (reference: string) => useHeldStore((s) => s.held.includes(reference));
export const hold = (reference: string) => useHeldStore.setState((s) => ({ held: [...s.held, reference] }));
export const release = (reference: string) => useHeldStore.setState((s) => ({ held: s.held.filter((r) => r !== reference) }));
