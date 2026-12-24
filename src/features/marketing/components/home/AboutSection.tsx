import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/common/Button";
import { Icon } from "@/components/icons";

export default function AboutSection() {
  return (
    <section className="section">
      <div className="site-container grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border">
          <Image
            src="/images/about-travellers.jpg"
            alt="A family taking a selfie at the open boot of their cab"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div>
          <p className="eyebrow">About GoCabxi</p>
          <h2 className="section-title">Your Trusted Partner for Bangalore Taxi Services</h2>

          <p className="mt-4 text-sm leading-6 sm:text-base">
            Gocabxi offers reliable and comfortable taxi services in Bangalore,
            making every journey simple and hassle-free. From airport transfers
            to outstation trips, we ensure convenient travel with experienced
            drivers and well-maintained vehicles.
          </p>

          <ButtonLink href="/#" className="mt-6 h-11">
            Read more about us
            <Icon icon={ArrowRight} />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
