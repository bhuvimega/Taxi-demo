import { z } from "zod";
import { indiaDay } from "@/shared/utils/format-date";

export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** These documents always need an expiry date. */
export const EXPIRY_REQUIRED = ["driving_licence", "insurance", "permit", "fitness", "puc"];

export const IMAGE_TYPES = FILE_TYPES.filter((t) => t.startsWith("image/"));

/** "" when the file can be sent. `pictureOnly`: a photo, so no PDF. */
export function fileProblem(file: File, pictureOnly = false) {
  if (/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) return `HEIC photos are not supported. Use a ${pictureOnly ? "JPEG, PNG or WebP" : "JPEG, PNG, WebP or PDF"} file.`;
  if (!(pictureOnly ? IMAGE_TYPES : FILE_TYPES).includes(file.type)) return `Choose a ${pictureOnly ? "JPEG, PNG or WebP" : "PDF, JPEG, PNG or WebP"} file.`;
  return file.size > MAX_FILE_BYTES ? "The file must be 5 MB or smaller." : "";
}

const chosen = z.custom<File | null>();

export const uploadSchema = z
  .object({
    type: z.string(),
    documentNumber: z.string().trim(),
    issueDate: z.string(),
    expiryDate: z.string(),
    file: chosen,
    back: chosen,
  })
  .superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const today = indiaDay();
    if (!v.type) add("type", "Choose the document type.");
    if (v.documentNumber.length > 60) add("documentNumber", "Use 60 characters or fewer.");
    if (v.issueDate && v.issueDate > today) add("issueDate", "The issue date cannot be in the future.");
    if (!v.expiryDate) {
      if (EXPIRY_REQUIRED.includes(v.type)) add("expiryDate", "Enter the expiry date.");
    } else if (v.issueDate && v.expiryDate < v.issueDate) add("expiryDate", "The expiry date cannot be before the issue date.");
    else if (v.expiryDate < today) add("expiryDate", "The expiry date cannot be in the past.");
    if (!v.file) add("file", "Choose the front file.");
    for (const key of ["file", "back"] as const) {
      const file = v[key];
      const problem = file ? fileProblem(file) : "";
      if (problem) add(key, problem);
    }
  });

export type UploadValues = z.infer<typeof uploadSchema>;

export const rejectSchema = z.object({
  reason: z.string().trim().min(1, "Enter the reason.").max(500, "Use 500 characters or fewer."),
});
