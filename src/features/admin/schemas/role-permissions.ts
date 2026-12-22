// The answer of GET /roles/{key}/permissions, e.g. { role: "finance", count: 21, permissions: ["bookings.view", ...] }.
// Swagger does not describe it, so it is checked here: any other shape is an error, never "no permissions".
import { z } from "zod";

export const rolePermissionsSchema = z.object({
  role: z.string(),
  count: z.number(),
  permissions: z.array(z.string().regex(/^[^.]+\.[^.]+$/)),
});

/** ["invoices.create", "invoices.view"] -> [["invoices", ["create", "view"]]], in the order received. */
export function groupByModule(permissions: string[]): [string, string[]][] {
  const groups = new Map<string, string[]>();
  for (const p of permissions) {
    const [module, action] = p.split(".");
    groups.set(module, [...(groups.get(module) ?? []), action]);
  }
  return [...groups];
}
