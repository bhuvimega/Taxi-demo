// features/documents/utils/documents.ts: reads the API's document answers and words them for the screen.
import type { ChipTone } from "@/components/common/Chip";
import { ApiError, errorMessage, isApiError } from "@/shared/api/api-error";
import { GOCABXI_API } from "@/shared/endpoints";
import { indiaDay } from "@/shared/utils/format-date";
import { isObj, str } from "@/shared/utils/pick";
import type { DocumentTypes, FileLink, OwnerDocument, OwnerType } from "../types/document.types";

export const STATUSES: Record<string, { label: string; tone: ChipTone }> = {
  pending: { label: "Waiting for check", tone: "highlight" },
  verified: { label: "Verified", tone: "soft" },
  rejected: { label: "Rejected", tone: "danger" },
  replaced: { label: "Replaced", tone: "muted" },
};

export const OWNER_LABELS: Record<OwnerType, string> = { vendor: "Company", driver: "Driver", vehicle: "Vehicle" };

/** The list the vendor reads and uploads to. */
export const vendorBase = (ownerType: OwnerType, ownerId = "") =>
  ownerType === "driver" ? GOCABXI_API.vendor.driverDocuments(ownerId) : ownerType === "vehicle" ? GOCABXI_API.vendor.vehicleDocuments(ownerId) : GOCABXI_API.vendor.documents;

export const adminBase = (ownerType: OwnerType, ownerId: string) => GOCABXI_API.admin.ownerDocuments(`${ownerType}s`, ownerId);

/** The id of the company, driver or vehicle a document belongs to; "" when the API does not say. */
export const ownerIdOf = (d: OwnerDocument) => (d.ownerType === "vendor" ? d.vendorId : d.ownerType === "driver" ? d.driverId : d.ownerType === "vehicle" ? d.vehicleId : "");

export const ownerPage = (d: OwnerDocument) => {
  const id = ownerIdOf(d);
  if (!id) return "";
  const section = d.ownerType === "vehicle" ? "fleet" : `${d.ownerType}s`;
  return `/admin/${section}/${encodeURIComponent(id)}`;
};

const text = (v: unknown) => str(v) ?? "";
const day = (v: unknown) => text(v).slice(0, 10);

const readDocument = (v: Record<string, unknown>): OwnerDocument => ({
  id: String(v.id),
  ownerType: v.ownerType === "vendor" || v.ownerType === "driver" || v.ownerType === "vehicle" ? v.ownerType : "",
  vendorId: text(v.vendorId),
  driverId: text(v.driverId),
  vehicleId: text(v.vehicleId),
  type: text(v.type),
  typeLabel: text(v.typeLabel) || text(v.type),
  documentNumber: text(v.documentNumber),
  issueDate: day(v.issueDate),
  expiryDate: day(v.expiryDate),
  files: (Array.isArray(v.files) ? v.files : []).flatMap((f) =>
    isObj(f) && (f.side === "front" || f.side === "back") ? [{ side: f.side, contentType: text(f.contentType) }] : [],
  ),
  status: text(v.status),
  rejectionReason: text(v.rejectionReason),
  uploadedAt: text(v.uploadedAt),
  vendorName: text(v.vendorName),
});

/** The API sends a plain list. An answer that cannot be read counts as a failure, not as "no documents". */
export function readDocuments(data: unknown): OwnerDocument[] {
  const list = Array.isArray(data) ? data : isObj(data) ? [data.documents, data.items, data.data].find(Array.isArray) : undefined;
  if (!list) throw new ApiError(502, "The documents could not be read.");
  return list.flatMap((v) => (isObj(v) && v.id ? [readDocument(v)] : []));
}

export function readDocumentTypes(data: unknown): DocumentTypes {
  const list = (key: OwnerType) => {
    const items = isObj(data) ? data[key] : undefined;
    return (Array.isArray(items) ? items : []).flatMap((t) => (isObj(t) && str(t.key) ? [{ key: String(t.key), label: text(t.label) || String(t.key) }] : []));
  };
  const types = { vendor: list("vendor"), driver: list("driver"), vehicle: list("vehicle") };
  if (!types.vendor.length && !types.driver.length && !types.vehicle.length) throw new ApiError(502, "The document types could not be read.");
  return types;
}

/** The API's links work for 5 minutes. */
const LINK_MS = 5 * 60_000;

/** Only an https link is used. */
export function readFileLink(data: unknown): FileLink {
  const url = isObj(data) ? text(data.url) : "";
  if (!/^https:\/\//i.test(url) || !isObj(data)) throw new ApiError(502, "The file link could not be read.");
  const expires = Date.parse(text(data.expiresAt));
  return { url, expiresAt: Number.isNaN(expires) ? Date.now() + LINK_MS : expires, contentType: text(data.contentType) };
}

/** What "/auth/me" says about the Vendor Admin role. "unknown": the answer has no readable list of roles. */
export function vendorAdminRole(me: unknown): "admin" | "other" | "unknown" {
  const roles = isObj(me) ? me.roles : undefined;
  if (!Array.isArray(roles)) return "unknown";
  if (roles.some((r) => isObj(r) && r.key === "vendor_admin")) return "admin";
  return roles.every((r) => isObj(r) && str(r.key)) ? "other" : "unknown";
}

/** "Upload again" is not needed when a newer document of the same type is waiting or verified. "other" may be many things. */
export const canUploadAgain = (d: OwnerDocument, all: OwnerDocument[]) =>
  d.status === "rejected" &&
  (d.type === "other" ||
    !all.some((o) => o.type === d.type && (o.status === "pending" || o.status === "verified") && Date.parse(o.uploadedAt) > Date.parse(d.uploadedAt)));

/** How many days before a document ends it is marked. */
const WARN_DAYS = 30;

/** "Expired", "Expires soon" or "", by the date in India. A replaced document is not marked. */
export function expiryWarning(d: Pick<OwnerDocument, "expiryDate" | "status">) {
  if (!d.expiryDate || d.status === "replaced") return "";
  if (d.expiryDate < indiaDay()) return "Expired";
  return d.expiryDate <= indiaDay(WARN_DAYS) ? "Expires soon" : "";
}

/** "1.4 MB", "320 KB". */
export const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** What a failed upload says. A 503 means storage is off: nothing was saved. */
export const uploadError = (e: unknown) =>
  isApiError(e) && e.status === 503 ? "File upload is not available right now. Please try again later." : errorMessage(e);
