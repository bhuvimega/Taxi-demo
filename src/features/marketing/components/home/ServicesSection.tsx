import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import { servicesData } from "./servicesData";
import { Icon, IconTile } from "@/components/icons";

export default function ServicesSection() {
  return (
    <section id="services" className="section section-brand scroll-mt-24">
      <div className="site-container">
        <SectionHeading
          eyebrow="Our Services"
          title="Our Outstation Taxi Services"
          description="Whether you're planning a long-distance trip, catching a flight or exploring the city, Gocabxi offers convenient taxi services to suit your travel needs. Choose your preferred service and enjoy a comfortable journey with us."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {servicesData.map(({ title, description, linkText, href, icon: ItemIcon }) => (
            <article key={title} className="feature-card">
              <IconTile icon={ItemIcon} tone="brand" iconSize={21} />

              <h3 className="feature-card-title">{title}</h3>
              <p className="feature-card-text flex-1">{description}</p>

              <Link href={href} className="feature-card-link">
                {linkText}
                <Icon icon={ArrowRight} size={17} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
