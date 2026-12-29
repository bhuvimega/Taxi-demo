"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Quote, Star } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import { initials } from "@/shared/utils/format-text";
import { testimonialsData } from "./testimonialsData";
import { Icon } from "@/components/icons";
import { ButtonLink } from "@/components/common/Button";

const noSubscribe = () => () => {};

export default function Testimonials() {
  // false on the server and during hydration, true afterwards.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  return (
    <section className="section section-brand">
      <div className="site-container">
        <SectionHeading
          title="What Our Customers Say About Gocabxi"
          description="Your trust motivates us to make every journey better. We value every customer and continuously work towards delivering a comfortable and convenient travel experience."
        />

        {testimonialsData.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="feature-card">
                <p className="text-sm leading-6">Customer reviews coming soon</p>
              </div>
            ))}
          </div>
        ) : !mounted ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

                <blockquote className="mt-3 flex-1 text-sm leading-6">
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
        ) : (
          <SwiperTestimonials />
        )}

        <div className="mt-8 flex justify-center">
          <ButtonLink href="/reviews" variant="highlight" className="h-11">
            READ MORE CUSTOMER REVIEWS
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function SwiperTestimonials() {
  const [SwiperComponents, setSwiperComponents] = useState<{
    Swiper: typeof import("swiper/react").Swiper;
    SwiperSlide: typeof import("swiper/react").SwiperSlide;
    Navigation: typeof import("swiper/modules").Navigation;
    A11y: typeof import("swiper/modules").A11y;
  } | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      import("swiper/react"),
      import("swiper/modules"),
      import("swiper/css"),
      import("swiper/css/navigation"),
    ]).then(([reactSwiper, modules]) => {
      if (active) {
        setSwiperComponents({
          Swiper: reactSwiper.Swiper,
          SwiperSlide: reactSwiper.SwiperSlide,
          Navigation: modules.Navigation,
          A11y: modules.A11y,
        });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (!SwiperComponents) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {testimonialsData.map(({ name, route, rating, quote }) => (
          <figure key={name} className="feature-card">
            <p className="text-sm leading-6">“{quote}”</p>
            <p className="mt-3 text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted-foreground">{route}</p>
            <p className="mt-2 text-xs">{rating} out of 5 stars</p>
          </figure>
        ))}
      </div>
    );
  }

  const { Swiper, SwiperSlide, Navigation, A11y } = SwiperComponents;

  return (
    <Swiper
      modules={[Navigation, A11y]}
      spaceBetween={20}
      slidesPerView={1}
      navigation
      watchOverflow
      breakpoints={{
        640: { slidesPerView: 2, spaceBetween: 20 },
        1024: { slidesPerView: 3, spaceBetween: 24 },
      }}
      className="testimonials-swiper"
    >
      {testimonialsData.map(({ name, route, rating, quote }) => (
        <SwiperSlide key={name} className="h-auto">
          <figure className="feature-card flex h-full flex-col">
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
            <blockquote className="mt-3 flex-1 text-sm leading-6">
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
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
