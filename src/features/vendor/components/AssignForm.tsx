"use client";

import { AdminError } from "@/features/admin/components/AdminState";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { Select } from "@/components/form";
import { useAssignPickers } from "../hooks/use-vendor-offers";

type Props = {
  reasonRequired?: boolean;
  submitLabel: string;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
};

/** The two selects (and the reason) of Assign and Reassign. */
export default function AssignForm({ reasonRequired = false, submitLabel, onSubmit, onCancel }: Props) {
  const p = useAssignPickers(reasonRequired);

  return (
    <>
      <div className="mb-5">
        <Select
          control={p.control}
          name="driverId"
          label="Driver"
          required
          placeholder={p.loading ? "Loading..." : "Choose..."}
          disabled={p.loading}
          error={p.error || undefined}
          hint={!p.loading && !p.error && p.drivers.length === 0 ? "You have no active driver to send." : undefined}
          options={p.drivers}
        />
      </div>
      {p.driverId &&
        (p.driverLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : p.driverError ? (
          <AdminError message={p.driverError} />
        ) : (
          // The vehicle list belongs to one driver, so another driver starts the form again.
          <>
            {p.noVehicle && <p className="mb-3 text-sm text-destructive">This driver has no active vehicle. Link one on the driver&apos;s page.</p>}
            <EntityForm key={p.driverId} spec={p.fields} submitLabel={submitLabel} onSubmit={(payload) => onSubmit({ driverId: p.driverId, ...payload })} onCancel={onCancel} />
          </>
        ))}
    </>
  );
}
