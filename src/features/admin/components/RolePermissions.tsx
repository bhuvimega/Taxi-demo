import { Chip } from "@/components/common/Chip";
import { labelFromKey } from "@/shared/utils/format-text";
import { useRolePermissions } from "../hooks/use-admin-pages";
import { AdminError, AdminLoading } from "./AdminState";

/** One role's permissions, grouped by module. Read only. */
export function RolePermissions({ roleKey }: { roleKey: string }) {
  const { groups, total, loading, error, reload } = useRolePermissions(roleKey);

  if (loading) return <AdminLoading rows={3} />;
  if (error) return <AdminError message={error} onRetry={reload} />;
  if (total === 0)
    return (
      <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
        This role has no permissions.
      </p>
    );

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "permission" : "permissions"}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {groups.map(([module, actions]) => (
          <li key={module} className="min-w-0 rounded-xl border p-4">
            <h3 className="mb-2 break-words text-sm font-semibold">{labelFromKey(module)}</h3>
            <div className="flex flex-wrap gap-2">
              {actions.map((a) => (
                <Chip key={a} tone="soft">
                  {labelFromKey(a)}
                </Chip>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
