"use client";
import { PageHeader } from "@/features/admin/components/PageHeader";

const SECTIONS = ["Popular routes", "Popular destinations", "Testimonials", "Blog", "SEO metadata", "Banners"];

// TODO: connect the API when the endpoint is available.
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="CMS" description="Content shown on the website." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map((title) => (
          <section key={title} className="panel min-w-0 p-4 sm:p-6" aria-label={title}>
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Nothing here yet.</p>
          </section>
        ))}
      </div>
    </div>
  );
}
