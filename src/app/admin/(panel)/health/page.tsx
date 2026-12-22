"use client";
import { useAdminHealth } from "@/features/admin";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdminLoading } from "@/features/admin/components/AdminState";
import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";

export default function Page() {
  const { api, ready, refreshing, refresh } = useAdminHealth();
  const cards = [
    { title: "API", check: api },
    { title: "Readiness", check: ready },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="System health"
        description="Whether the booking service is online and ready."
        actions={
          <Button size="none" className="h-11 rounded-xl px-5" onClick={refresh} loading={refreshing} loadingText="Checking...">
            Refresh
          </Button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map(({ title, check }) => (
          <section key={title} className="panel min-w-0 p-4 sm:p-6" aria-label={title} aria-live="polite">
            <h2 className="mb-3 font-semibold">{title}</h2>
            {check.loading ? (
              <AdminLoading rows={1} />
            ) : (
              <>
                <Chip tone={check.ok ? "soft" : "danger"}>{check.state}</Chip>
                {check.message && <p className="mt-2 break-words text-sm text-muted-foreground">{check.message}</p>}
                {check.lines.length > 0 && (
                  <dl className="mt-3">
                    {check.lines.map((l) => (
                      <div key={l.label} className="flex items-center justify-between gap-3 border-t py-3 text-sm">
                        <dt className="text-muted-foreground">{l.label}</dt>
                        <dd>
                          <Chip tone={l.ok ? "soft" : "danger"}>{l.value}</Chip>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
