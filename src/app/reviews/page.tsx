import type { Metadata } from "next";
import { Quote, Star } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import PageIntro from "@/components/common/PageIntro";
import { Icon } from "@/components/icons";
import { testimonialsData } from "@/features/marketing/components/home/testimonialsData";
import { initials } from "@/shared/utils/format-text";

export const metadata: Metadata = {
  title: "Customer Reviews | GoCabxi",
  description: "What our customers say about Gocabxi.",
};

export default function ReviewsPage() {
  return (
    <div className="bg-muted">
      <PageIntro
        eyebrow="Reviews"
        title="What Our Customers Say About Gocabxi"
        description="Your trust motivates us to make every journey better. We value every customer and continuously work towards delivering a comfortable and convenient travel experience."
      />

      <div className="narrow-container py-12 sm:py-16">
        {testimonialsData.length === 0 ? (
          <EmptyState title="Customer reviews coming soon" />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {testimonialsData.map(({ name, route, rating, quote }) => (
              <figure key={name} className="feature-card flex h-full flex-col">
                <Icon icon={Quote} size={26} strokeWidth={2.5} />

                <div
                  role="img"
                  aria-label={`${rating} out of 5 stars`}
                  className="mt-3 flex gap-0.5"
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <Icon
                      icon={Star}
                      key={i}
                      className={i < rating ? "fill-highlight" : ""}
                    />
                  ))}
                </div>

                <blockquote className="mt-3 flex-1 break-words text-sm leading-6">
                  “{quote}”
                </blockquote>

                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="avatar" aria-hidden="true">
                    {initials(name)}
                  </span>

                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {route}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
