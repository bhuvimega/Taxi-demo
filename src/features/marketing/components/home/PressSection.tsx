import Image from "next/image";
import SectionHeading from "@/components/common/SectionHeading";
import { pressData } from "./pressData";

export default function PressSection() {
  return (
    <section className="section bg-muted">
      <div className="site-container">
        <SectionHeading
          align="center"
          eyebrow="Press Release"
          title="Featured Press Releases"
          description="Gocabxi's trusted taxi services featured across leading news and media platforms."
        />

        {pressData.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="feature-card">
                <p className="text-sm leading-6">Press coverage coming soon</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
            {pressData.map(({ outlet, color, logo, url }) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="feature-card min-h-11 items-center justify-center p-3 text-center shadow-sm focus-ring sm:p-6"
              >
                {logo ? (
                  <span className="relative block h-10 w-full">
                    <Image
                      src={logo}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 33vw, 50vw"
                      className="object-contain"
                    />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className={`text-lg font-extrabold leading-7 tracking-tight sm:text-2xl sm:leading-8 ${color}`}
                  >
                    {outlet}
                  </span>
                )}
                <h3 className="mt-2 text-xs leading-5 text-muted-foreground sm:text-sm">
                  {outlet}
                </h3>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
