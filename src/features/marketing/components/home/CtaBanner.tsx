import { ArrowRight, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/common/Button";
import { Icon } from "@/components/icons";
import { CtaCard } from "@/features/routes/components/RouteFaq";

export default function CtaBanner() {
  return (
    <section className="pb-16 sm:pb-20">
      <div className="site-container">
        <CtaCard
          title="Ready for your next journey?"
          description="Lock a guaranteed, all-inclusive fare in seconds — free cancellation up to 6 hours before pickup."
        >
          {/* side by side from lg, stacked before that so the text keeps its room */}
          <div className="flex shrink-0 flex-col gap-3 lg:flex-row">
            <ButtonLink href="/#" variant="accent" className="h-12 shrink-0 px-6">
              Book a Cab <Icon icon={ArrowRight} />
            </ButtonLink>

            <ButtonLink href="/routes" variant="light" className="h-12 shrink-0 px-6">
              Explore Routes <Icon icon={ChevronRight} />
            </ButtonLink>
          </div>
        </CtaCard>
      </div>
    </section>
  );
}
