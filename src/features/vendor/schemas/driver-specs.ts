// features/vendor/schemas/driver-specs.ts: the vendor's driver form (CreateDriverDto / UpdateDriverDto).
import type { FieldSpec } from "@/features/admin/schemas/form";

type Choices = { value: string; label: string }[];

const same = (...values: string[]) => values.map((value) => ({ value, label: value }));

const LICENSE_CATEGORIES = same("LMV", "LMV-NT", "LMV-TR", "TRANS", "HMV", "HGMV", "HPMV", "MGV", "OTHER");
const GENDERS = [{ value: "male", label: "Male" }, { value: "female", label: "Female" }, { value: "other", label: "Other" }];
export const GOV_ID_TYPES = [{ value: "aadhaar", label: "Aadhaar" }, { value: "pan", label: "PAN" }, { value: "voter_id", label: "Voter ID" }, { value: "passport", label: "Passport" }, { value: "other", label: "Other" }];

/** The saved numbers' last 4 characters; only an edit has them. */
type Saved = { licenseNumber: string; govIdNumber: string };

const retype = (last4: string) => (last4 ? `Saved number ends in ${last4}. To change it, type the full number again.` : undefined);

/**
 * The city choices are the vendor's own cities. Editing (`saved`) has no mobile, which the API does not let change,
 * and the two number boxes start empty.
 */
export function driverSpec(cities: Choices, saved?: Saved): FieldSpec[] {
  const spec: FieldSpec[] = [
    { name: "fullName", label: "Full name", type: "text", required: true, group: "Driver" },
    { name: "mobile", label: "Mobile", type: "text", required: true, hint: "+91 and 10 digits. The driver signs in with an OTP on this number." },
    { name: "email", label: "Email", type: "text" },
    { name: "dateOfBirth", label: "Date of birth", type: "date" },
    { name: "gender", label: "Gender", type: "select", options: GENDERS },
    { name: "address", label: "Address", type: "textarea" },
    { name: "cityId", label: "City", type: "select", options: cities },
    { name: "licenseNumber", label: "Licence number", type: "text", required: !saved, hint: retype(saved?.licenseNumber ?? ""), group: "Licence" },
    { name: "licenseCategory", label: "Licence category", type: "select", required: true, options: LICENSE_CATEGORIES },
    { name: "licenseIssueDate", label: "Licence issue date", type: "date" },
    { name: "licenseExpiry", label: "Licence expiry", type: "date", required: true },
    { name: "govIdType", label: "Government ID type", type: "select", options: GOV_ID_TYPES, group: "Government ID" },
    { name: "govIdNumber", label: "Government ID number", type: "text", hint: retype(saved?.govIdNumber ?? "") },
    { name: "emergencyContactName", label: "Contact name", type: "text", group: "Emergency contact" },
    { name: "emergencyContactMobile", label: "Contact mobile", type: "text", hint: "+91 and 10 digits." },
  ];
  return saved ? spec.filter((f) => f.name !== "mobile") : spec;
}
