import Image from "next/image";
import { ButtonLink } from "@/components/common/Button";
import BookingForm from "./BookingForm";

/**
 * Server component: image + headline render with no JavaScript.
 * Only <BookingForm /> is a client component.
 */
export default function HeroBooking() {
  return (
    <section className="relative isolate min-h-[560px] sm:min-h-[580px] max-sm:min-h-0">
      <Image
        src="/images/hero-travel.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-overlay/65" />

      <div className="site-container pb-16 pt-16 sm:pt-[72px] max-sm:pt-6 max-md:pb-6">
        <div className="mx-auto max-w-[760px] text-center">
          <h1 className="text-[38px] font-extrabold leading-[1.08] tracking-[-1.5px] text-white sm:text-5xl lg:text-[60px] max-sm:text-[28px] max-sm:tracking-[-0.5px]">
            Your Journey, Our Priority&nbsp;–
            <br />
            <span className="text-highlight">Book Your Bangalore Outstation Cabs Today!</span>
          </h1>

          <p className="mx-auto mt-6 max-w-[650px] text-sm font-medium leading-6 text-white/90 sm:text-base max-md:mt-3">
            Enjoy safe, comfortable and hassle-free journeys with Gocabxi. Book
            reliable taxis for outstation trips and airport taxi services in
            Bangalore.
          </p>

          <ButtonLink href="/#services" variant="highlight" className="mt-6 h-11 max-md:mt-4">
            Explore Our Services
          </ButtonLink>
        </div>

        <BookingForm />
      </div>
    </section>
  );
}
