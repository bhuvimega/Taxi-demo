export type OwnerType = "vendor" | "driver" | "vehicle";
export type DocumentStatus = "pending" | "verified" | "rejected" | "replaced";
export type FileSide = "front" | "back";

export type DocumentFile = { side: FileSide; contentType: string };

export type OwnerDocument = {
  id: string;
  ownerType: OwnerType | "";
  vendorId: string;
  driverId: string;
  vehicleId: string;
  type: string;
  typeLabel: string;
  documentNumber: string;
  /** "YYYY-MM-DD" or "". */
  issueDate: string;
  expiryDate: string;
  files: DocumentFile[];
  status: string;
  rejectionReason: string;
  uploadedAt: string;
  /** Only the admin queue sends it. */
  vendorName: string;
};

export type DocumentType = { key: string; label: string };
export type DocumentTypes = Record<OwnerType, DocumentType[]>;

export type FileLink = { url: string; expiresAt: number; contentType: string };
