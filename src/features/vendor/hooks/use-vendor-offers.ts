"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { reasonFields, requiredReasonFields } from "@/features/admin/schemas/specs";
import type { FieldSpec } from "@/features/admin/schemas/form";
import { cell, extractRows, type Row } from "@/features/admin/utils/rows";
import { errorMessage } from "@/shared/api/api-error";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuthStatus } from "@/shared/auth/token-store";
import { vendorMutations, vendorQueries } from "../api/vendor.queries";
import { linkedVehicles, sendsLinks } from "../utils/driver";
import { isOpen, readOffer, type Offer } from "../utils/offer";

export type OfferTab = "new" | "accepted" | "rejected" | "expired";

type OfferAction = "accept" | "reject" | "assign" | "reassign" | "release";

/** The API statuses each tab asks for. */
const STATUSES: Record<OfferTab, string[]> = {
  new: ["offered"],
  accepted: ["accepted"],
  rejected: ["rejected"],
  expired: ["expired", "withdrawn"],
};

/** How often the inbox is read again while the page is on screen. */
const REFRESH_MS = 45_000;

/** The time now, updated every second while `ticking`, for the "time left" countdown. */
export function useNow(ticking: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking]);
  return now;
}

/** How many new offers can still be answered, for the menu badge (the same list as the "New offers" tab). */
export function useNewOffersCount() {
  const enabled = useAuthStatus("customer") === "in";
  const list = useQuery({ ...vendorQueries.offers("offered"), enabled });
  const offers = extractRows(list.data).map(readOffer);
  const now = useNow(offers.some((o) => o.deadline !== null));
  return offers.filter((o) => isOpen(o, now)).length;
}

/** An offer's driver name and registration number, looked up by id when the offer only sends ids. */
function withNames(offer: Offer, drivers: Row[], vehicles: Row[]): Offer {
  const a = offer.assignment;
  const driverName = a.driverName || (drivers.find((d) => String(d.id) === a.driverId)?.fullName as string | undefined) || "";
  const registration = a.registration || (vehicles.find((v) => String(v.id) === a.vehicleId)?.registrationNumber as string | undefined) || "";
  return { ...offer, assignment: { ...a, driverName, registration } };
}

/** The vendor's drivers and vehicles, loaded only when needed. */
function useFleet(needed: boolean) {
  const enabled = useAuthStatus("customer") === "in" && needed;
  const drivers = useQuery({ ...vendorQueries.drivers(), enabled });
  const vehicles = useQuery({ ...vendorQueries.vehicles(), enabled });
  const failed = drivers.error ?? vehicles.error;
  return {
    drivers: extractRows(drivers.data),
    vehicles: extractRows(vehicles.data),
    loading: drivers.isPending || vehicles.isPending,
    error: failed ? errorMessage(failed) : "",
  };
}

/** The offers inbox: the chosen tab and its offers. */
export function useVendorOffers() {
  const enabled = useAuthStatus("customer") === "in";
  // The tab is kept in the URL (?tab=accepted), so other pages can link to it.
  const asked = useSearchParams().get("tab") ?? "";
  const tab = (Object.keys(STATUSES).includes(asked) ? asked : "new") as OfferTab;
  const setTab = (next: OfferTab) => window.history.replaceState(null, "", `?tab=${next}`);
  // The query library pauses the interval while the tab is hidden.
  const lists = useQueries({ queries: STATUSES[tab].map((status) => ({ ...vendorQueries.offers(status), enabled, refetchInterval: REFRESH_MS })) });
  const fleet = useFleet(tab === "accepted");
  const offers = lists.flatMap((list) => extractRows(list.data).map(readOffer)).map((o) => withNames(o, fleet.drivers, fleet.vehicles));
  const now = useNow(tab === "new" && offers.some((o) => o.deadline !== null));
  // A failed background refresh keeps what is on screen.
  const failed = lists.find((list) => list.isLoadingError);

  return {
    tab,
    setTab,
    loading: lists.some((list) => list.isPending),
    error: failed ? errorMessage(failed.error) : "",
    reload: () => lists.forEach((list) => void list.refetch()),
    offers,
    now,
  };
}

/** One offer: its details, accepting or rejecting it, and who is sent. */
export function useVendorOffer(id: string) {
  const enabled = useAuthStatus("customer") === "in";
  const record = useQuery({ ...vendorQueries.offer(id), enabled });
  const read = readOffer(record.data);
  const fleet = useFleet(read.status === "accepted");
  const offer = withNames(read, fleet.drivers, fleet.vehicles);
  const now = useNow(offer.status === "offered" && offer.deadline !== null);
  const client = useQueryClient();
  // A refused answer (e.g. 409: expired or taken) also means the screen is out of date.
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.vendor.offers() });
  const accept = useMutation(vendorMutations.acceptOffer(id));
  const reject = useMutation(vendorMutations.rejectOffer(id));
  const assign = useMutation(vendorMutations.assignOffer(id));
  const reassign = useMutation(vendorMutations.reassignOffer(id));
  const release = useMutation(vendorMutations.releaseOffer(id));
  const [action, setAction] = useState<OfferAction | null>(null);
  const all = [accept, reject, assign, reassign, release];
  const failed = all.find((m) => m.error)?.error;
  /** The dialog closes before sending, so it cannot be sent twice. */
  const post = (mutation: typeof reject) => async (body: Row) => {
    setAction(null);
    mutation.mutate(body, { onError: refresh });
  };
  const success = assign.isSuccess
    ? "Driver and vehicle assigned."
    : reassign.isSuccess
      ? "Driver changed."
      : release.isSuccess
        ? "Booking released."
        : accept.isSuccess
          ? "Booking accepted. Assign a driver and vehicle next."
          : reject.isSuccess
            ? "Offer rejected."
            : "";

  return {
    loading: record.isPending,
    error: record.isError ? errorMessage(record.error) : "",
    reload: () => void record.refetch(),
    empty: offer.lines.length === 0 && !offer.status && Object.keys(offer.rest).length === 0,
    offer,
    now,
    open: isOpen(offer, now),
    action,
    canAssign: offer.status === "accepted" && !offer.assignment.assigned && !offer.started,
    canChange: offer.status === "accepted" && offer.assignment.assigned && !offer.started,
    ask: (next: OfferAction) => {
      all.forEach((m) => m.reset());
      setAction(next);
    },
    close: () => setAction(null),
    accept: () => {
      setAction(null);
      accept.mutate(undefined, { onError: refresh });
    },
    reject: post(reject),
    assign: post(assign),
    reassign: post(reassign),
    release: post(release),
    sending: all.some((m) => m.isPending),
    success,
    actionError: failed ? errorMessage(failed) : "",
  };
}

/** The assign form's choices: an active driver first, then one of that driver's active vehicles. */
export function useAssignPickers(reasonRequired: boolean) {
  const fleet = useFleet(true);
  const form = useForm({ defaultValues: { driverId: "" } });
  const driverId = useWatch({ control: form.control, name: "driverId" });
  const driver = useQuery({ ...vendorQueries.driver(driverId), enabled: driverId !== "" });
  const drivers = fleet.drivers
    .filter((d) => d.status === "active" && d.assignable !== false)
    .map((d) => ({ value: String(d.id), label: cell(d.fullName) }));
  // Without the driver's links in the answer, every active vehicle is offered.
  const linked = sendsLinks(driver.data) ? linkedVehicles(driver.data, fleet.vehicles).map((v) => v.id) : null;
  const vehicles = fleet.vehicles
    .filter((v) => v.status === "active" && (!linked || linked.includes(String(v.id))))
    .map((v) => ({ value: String(v.id), label: cell(v.registrationNumber) }));
  const fields: FieldSpec[] = [
    { name: "vehicleId", label: "Vehicle", type: "select", required: true, options: vehicles },
    ...(reasonRequired ? requiredReasonFields : reasonFields),
  ];

  return {
    control: form.control,
    driverId,
    drivers,
    fields,
    loading: fleet.loading,
    error: fleet.error,
    driverLoading: driverId !== "" && driver.isPending,
    driverError: driver.isError ? errorMessage(driver.error) : "",
    noVehicle: vehicles.length === 0,
  };
}
