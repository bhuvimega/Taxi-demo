"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { initialValues } from "@/features/admin/schemas/form";
import { vendorSpec } from "@/features/admin/schemas/specs";
import { extractRows, cell, pretty, type Row } from "@/features/admin/utils/rows";
import { vendorBody, vendorRow, vendorView } from "@/features/admin/utils/vendor";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { useAuthStatus } from "@/shared/auth/token-store";
import { isObj, pick, str } from "@/shared/utils/pick";
import { vendorMutations, vendorQueries } from "../api/vendor.queries";

const options = (data: unknown) => extractRows(data).map((r) => ({ value: String(r.id), label: cell(r.name) }));

/** The banner above the details, by status. A turned-away or stopped vendor is shown the API's reason instead. */
const NOTICES: Record<string, string> = {
  draft: "Fill in your details and submit them for approval.",
  submitted: "We are reviewing your details.",
  under_review: "We are reviewing your details.",
  approved: "Approved. Waiting for activation.",
  active: "You are active and can receive bookings.",
};
const STOPPED = ["rejected", "suspended", "deactivated"];

/** The last 4 digits of the saved bank account (the API may already send it masked). */
const last4 = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).slice(-4) : "");
const masked = (v: unknown) => (last4(v) ? `•••• ${last4(v)}` : v);

/** The record as the vendor page words it: trip types as words, "Address line 1/2", the account number hidden. */
function vendorWords(view: Row): Row {
  const address = (value: unknown) =>
    isObj(value)
      ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key.replace(/^line([12])$/, "address line $1"), v]))
      : value;
  const out: Row = { ...view };
  if (Array.isArray(out.serviceTypes)) out.serviceTypes = out.serviceTypes.map((v) => pretty(String(v)));
  if (out.address) out.address = address(out.address);
  if (out.billingAddress) out.billingAddress = address(out.billingAddress);
  if (isObj(out.bank) && out.bank.accountNumber) out.bank = { ...out.bank, accountNumber: masked(out.bank.accountNumber) };
  if (out.accountNumber) out.accountNumber = masked(out.accountNumber);
  return out;
}

/** The signed-in vendor's own details, with city and vehicle type names instead of ids; editing them and sending them for review. */
export function useVendorProfile() {
  const enabled = useAuthStatus("customer") === "in";
  const profile = useQuery({ ...vendorQueries.profile(), enabled });
  const cities = useQuery({ ...vendorQueries.cities(), enabled });
  const categories = useQuery({ ...vendorQueries.vehicleCategories(), enabled });
  const status = isApiError(profile.error) ? profile.error.status : 0;
  const save = useMutation(vendorMutations.update());
  const submit = useMutation(vendorMutations.submit());
  const [action, setAction] = useState<"edit" | "submit" | null>(null);

  // The admin's edit form (no mobile), with a hint that says which account is saved.
  const account = last4(pick(profile.data, ["bank.accountNumber", "accountNumber"]));
  const fields = vendorSpec(options(cities.data), options(categories.data), true).map((f) =>
    f.name === "accountNumber" && account
      ? { ...f, hint: `Saved account ends in ${account}. To change any bank detail, type the full account number again.` }
      : f,
  );
  const row = vendorRow(profile.data); // the edit form is flat
  const view = vendorView(profile.data, fields);
  const vendorStatus = str(pick(profile.data, ["status"])) ?? "";
  const reason = str(pick(profile.data, ["statusReason", "rejectionReason", "suspensionReason", "reason"]));
  const stopped = STOPPED.includes(vendorStatus);

  return {
    loading: profile.isPending,
    error: profile.isError ? errorMessage(profile.error) : "",
    /** The API refused: this number signed in fine, but it is not a vendor. */
    notVendor: status === 403 || status === 404,
    reload: () => void profile.refetch(),
    empty: !isObj(profile.data) || Object.keys(profile.data).length === 0,
    // The internal id means nothing to the vendor; the vendor code is shown instead.
    shown: vendorWords(Object.fromEntries(Object.entries(view).filter(([key]) => key !== "id"))),
    notice: stopped ? (reason ? `${pretty(vendorStatus)}: ${reason}` : `${pretty(vendorStatus)}.`) : (NOTICES[vendorStatus] ?? ""),
    stopped,
    status: vendorStatus,
    canSubmit: vendorStatus === "draft" || vendorStatus === "rejected",
    fields,
    row,
    action,
    open: (next: "edit" | "submit") => {
      submit.reset();
      setAction(next);
    },
    close: () => setAction(null),
    /** Only what changed is sent; nothing is sent when nothing changed. */
    update: async (payload: Row) => {
      const body = vendorBody(payload, initialValues(fields, row), profile.data);
      if (Object.keys(body).length === 0) return null;
      return save.mutateAsync(body);
    },
    /** Sends the confirmed details for review. The dialog closes first, so it cannot be confirmed twice. */
    send: () => {
      setAction(null);
      submit.mutate();
    },
    sending: submit.isPending,
    sent: submit.isSuccess ? "Submitted. We will review your details." : "",
    sendError: submit.isError ? errorMessage(submit.error) : "",
  };
}
