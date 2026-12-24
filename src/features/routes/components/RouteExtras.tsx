import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/common/SectionHeading";
import { customiseOptions, otherServices, perks, whyUs } from "@/content/route-defaults";
import { siteConfig } from "@/config/site";
import type { RoutePage } from "@/features/routes/utils/routes";
import TripLink from "./TripLink";
import { buttonClass } from "@/components/common/Button";
import { Icon, IconTile } from "@/components/icons";

/** Fill {from} / {to} / {airport} in the shared wording. */
const fill = (text: string, page: RoutePage) =>
  text
    .replaceAll("{from}", page.facts.from)
    .replaceAll("{to}", page.facts.to)
    .replaceAll("{airport}", page.facts.fromAirport);

/** Dark section: add-ons the customer can ask for. */
export function Customise({ page }: { page: RoutePage }) {
  const { facts: r } = page;
  const { checklist } = r;

  if (checklist)
    return (
      <section className="section bg-surface-dark text-surface-dark-foreground">
        <div className="site-container">
          <SectionHeading title={checklist.title} description={checklist.intro} />

          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {checklist.items.map(({ text, icon: ItemIcon }, i) => {
              const last = i === checklist.items.length - 1; // the last card is solid green
              return (
                <li key={text} className={`flex items-center gap-4 rounded-xl p-5 ${last ? "bg-brand text-on-brand" : "bg-surface-dark-foreground/10"}`}>
                  <IconTile icon={ItemIcon} tone={last ? "soft" : "brand"} size="sm" />
                  <p className={last ? "min-w-0 text-sm leading-6" : "min-w-0 text-sm leading-6 text-surface-dark-foreground/75"}>{text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    );

  return (
    <section className="section bg-surface-dark text-surface-dark-foreground [&_.eyebrow]:text-brand">
      <div className="site-container">
        <SectionHeading
          eyebrow="Make it yours"
          title={`Customise your ${r.from} to ${r.to} trip`}
          description="Add what you need while booking. Prices may change slightly when you add any of these."
        />

        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {customiseOptions.map(({ title, text, icon: ItemIcon }) => (
            <li key={title} className="flex gap-4 rounded-xl bg-surface-dark-foreground/10 p-5">
              <IconTile icon={ItemIcon} tone="brand" size="sm" />
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-surface-dark-foreground/75">{fill(text, page)}</p>
              </div>
            </li>
          ))}

          <li className="flex flex-col justify-center rounded-xl bg-brand p-5 text-on-brand">
            <h3 className="text-lg font-extrabold">Not sure what to pick?</h3>
            <p className="mt-1 text-sm">Our team can set it up for you on a call.</p>
            <a href={siteConfig.phone.href} className="mt-3 text-base font-extrabold hover:underline focus-ring">
              {siteConfig.phone.label} →
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}

/** "The best … taxi provider" — heading left, six reasons right. */
export function WhyUs({ page }: { page: RoutePage }) {
  const { facts: r } = page;
  const { whyChoose } = r;

  if (whyChoose)
    return (
      <section className="section">
        <div className="site-container">
          <SectionHeading eyebrow={whyChoose.eyebrow} title={whyChoose.title} description={whyChoose.intro} />

          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {whyChoose.items.map(({ title, text, icon: ItemIcon }) => (
              <li key={title} className="rounded-2xl border p-5">
                <IconTile icon={ItemIcon} size="sm" />
                <h3 className="mt-4 text-base font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-muted p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-6 text-body">{whyChoose.closing}</p>
            <TripLink trip="one-way" className={buttonClass({ variant: "highlight", className: "h-11 shrink-0 px-6" })}>
              {whyChoose.cta} <Icon icon={ArrowRight} />
            </TripLink>
          </div>
        </div>
      </section>
    );

  return (
    <section className="section">
      <div className="site-container grid gap-10 lg:grid-cols-[1fr_1.7fr]">
        <div>
          <p className="eyebrow">Why GoCabxi</p>
          <h2 className="section-title">
            The best {r.from} to {r.to} taxi provider
          </h2>
          <p className="section-lead">
            A booking journey built around transparency and trust, from quote to drop. Book on the website or the
            GoCabxi app for iOS and Android.
          </p>
          <TripLink trip="one-way" className={buttonClass({ variant: "accent", className: "mt-6 h-11 px-6" })}>
            Check fares <Icon icon={ArrowRight} />
          </TripLink>
        </div>

        <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {whyUs.map(({ title, text, icon: ItemIcon }) => (
            <li key={title} className="flex gap-3">
              <IconTile icon={ItemIcon} size="sm" />
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Three big reassurance columns. */
export function Perks({ page }: { page: RoutePage }) {
  // A written "Why choose us" section already covers these points.
  if (page.facts.whyChoose) return null;

  return (
    <section className="section bg-muted">
      <div className="site-container grid gap-8 md:grid-cols-3">
        {perks.map(({ title, text, icon: ItemIcon }) => (
          <div key={title}>
            <IconTile icon={ItemIcon} tone="brand" size="lg" iconSize="2xl" className="rounded-xl" />
            <h3 className="mt-5 text-xl font-extrabold">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-body">{fill(text, page)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Green section: other services from the same city. */
export function OtherServices({ page }: { page: RoutePage }) {
  const spacing = page.facts.slimLayout ? "-mb-3 mt-1 min-h-11" : "mt-4";
  const link = `${spacing} inline-flex items-center gap-1 text-sm font-bold hover:underline focus-ring`;
  return (
    <section className="section section-brand">
      <div className="site-container">
        <SectionHeading eyebrow="More from GoCabxi" title={`Other taxi services in ${page.facts.from}`} />

        <ul className="grid gap-5 md:grid-cols-3">
          {otherServices.map((s) => (
            <li key={s.title} className="flex flex-col rounded-2xl bg-card p-6 text-card-foreground">
              <IconTile icon={s.icon} tone="brand" />
              <h3 className="mt-4 text-lg font-extrabold">{fill(s.title, page)}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-body">{fill(s.text, page)}</p>
              {"trip" in s && s.trip ? (
                <TripLink trip={s.trip} className={link}>
                  {s.cta} <span aria-hidden="true">→</span>
                </TripLink>
              ) : (
                <Link href={s.href!} className={link}>
                  {s.cta} <span aria-hidden="true">→</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
