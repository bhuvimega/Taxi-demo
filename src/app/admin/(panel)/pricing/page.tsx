"use client";
import { ResourcePage } from "@/features/admin/components/ResourcePage";
import { pricingFields } from "@/features/admin/schemas/specs";
import { useAdminPricingFilters } from "@/features/admin";
import { SERVICE_TYPES } from "@/config/statuses";
import { humanize } from "@/shared/utils/format-text";
import { Button } from "@/components/common/Button";
import { Select } from "@/components/form";

export default function Page() {
  const { control, query, filtered, vehicles, cities, clear } = useAdminPricingFilters();

  return (
    <ResourcePage
      title="Pricing rules"
      path="admin/pricing-rules"
      spec={pricingFields}
      preferred={["name", "serviceType", "method", "baseFare", "perKmRate", "minimumFare", "isActive"]}
      note="Customers see fares only when a matching active rule exists for the trip type, vehicle and city. Test a rule in Fare preview."
      query={query}
      emptyText={filtered ? "No pricing rules match these filters." : undefined}
      filters={
        <div className="panel grid gap-3 p-4 sm:p-5 sm:grid-cols-2 sm:items-end lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
          <Select
            control={control}
            name="serviceType"
            label="Trip type"
            placeholder="All"
            options={SERVICE_TYPES.map((s) => ({
              value: s,
              label: humanize(s),
            }))}
          />
          <Select
            control={control}
            name="vehicleCategoryId"
            label="Vehicle"
            placeholder={vehicles.loading ? "Loading..." : "All"}
            disabled={vehicles.loading}
            error={vehicles.error || undefined}
            options={vehicles.options}
          />
          <Select
            control={control}
            name="cityId"
            label="Pickup city"
            placeholder={cities.loading ? "Loading..." : "All"}
            disabled={cities.loading}
            error={cities.error || undefined}
            options={cities.options}
          />
          <Button
            variant="light"
            size="none"
            className="h-12 w-full rounded-xl bg-muted px-6 text-foreground hover:bg-muted/70 lg:w-auto"
            onClick={clear}
          >
            Clear
          </Button>
        </div>
      }
    />
  );
}
