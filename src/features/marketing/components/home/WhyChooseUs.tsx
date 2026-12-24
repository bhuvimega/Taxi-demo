import SectionHeading from "@/components/common/SectionHeading";
import { reasonsData } from "./whyChooseUsData";
import { IconTile } from "@/components/icons";
import { ButtonLink } from "@/components/common/Button";
import { siteConfig } from "@/config/site";

export default function WhyChooseUs() {
  return (
    <section className="section section-brand">
      <div className="site-container">
        <SectionHeading
          eyebrow="Why GoCabxi"
          title="Why Choose Gocabxi?"
          description="At Gocabxi, we make every journey comfortable, safe and convenient. Whether you need a reliable Bangalore taxi service or a Bangalore outstation cab, enjoy a smooth travel experience from pickup to drop-off."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reasonsData.map(({ title, description, icon }) => (
            <article key={title} className="feature-card">
              <IconTile icon={icon} tone="brand" iconSize={21} />

              <h3 className="feature-card-title">{title}</h3>
              <p className="feature-card-text">{description}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <ButtonLink href={siteConfig.routes.booking} variant="highlight" className="h-11">
            Book Your Taxi Now
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
