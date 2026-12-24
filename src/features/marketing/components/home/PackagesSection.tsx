import SectionHeading from "@/components/common/SectionHeading";
import { ButtonLink } from "@/components/common/Button";
import { IconTile } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { packagesData } from "./packagesData";

export default function PackagesSection() {
  return (
    <section className="section section-brand">
      <div className="site-container">
        <SectionHeading
          title="Explore Our Travel Packages"
          description="From weekend escapes to memorable family vacations, Gocabxi helps you plan journeys that match your travel preferences. Choose your destination and explore convenient travel options for every occasion."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {packagesData.map(({ title, description, icon }) => (
            <article key={title} className="feature-card">
              <IconTile icon={icon} tone="brand" iconSize={21} />

              <h3 className="feature-card-title">{title}</h3>
              <p className="feature-card-text">{description}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <ButtonLink href={siteConfig.routes.booking} variant="highlight" className="h-11">
            PLAN YOUR TRIP
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
