import { useEffect } from 'react';
import { ArrowRight, MapPin, ShoppingBag, Sparkles, Users, Wind } from 'lucide-react';
import { AMOL_VALUES } from '../../data/amolData';
import { siteConfig } from '../../siteConfig';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonAnchor, ButtonLink } from '../../components/ui/Button';
import { StatPlaque } from '../../components/ui/Cards';
import { Kicker, PageHero } from '../../components/ui/Display';
import { SmartImage } from '../../components/ui/SmartImage';

const AMENITIES = [
  {
    id: 'ac',
    title: 'Air-Conditioned Dining Hall',
    subtitle: 'Clean climate-controlled family seating for lunch & dinner.',
    icon: Wind,
  },
  {
    id: 'family',
    title: 'Spacious Group Seating',
    subtitle: 'Dedicated booths & long tables built for families and groups.',
    icon: Users,
  },
  {
    id: 'hygiene',
    title: 'Spotless Hygiene Standards',
    subtitle: 'RO-purified water, strict daily sanitization & pure veg oils.',
    icon: Sparkles,
  },
  {
    id: 'takeaway',
    title: 'Quick Takeaway Counter',
    subtitle: 'Spill-proof piping-hot parcel service ready when you arrive.',
    icon: ShoppingBag,
  },
];

export function AboutPage() {
  usePublicSite('about', 'About Us');
  const { aboutPage } = siteConfig;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div id="about-subpage" className="bg-cream text-roast">
      <PageHero
        title="Amol Veg Resto"
        body={aboutPage.hero.description}
        action={
          <>
            <ButtonAnchor href="/menu/" variant="primary" size="md" iconRight={<ArrowRight aria-hidden />}>
              Explore Full Menu
            </ButtonAnchor>
            <ButtonLink to="/contact" variant="cream" size="md">
              Reserve a Table
            </ButtonLink>
          </>
        }
      />

      {/* Storefront Showcase + Stats */}
      <section className="container-page pt-16 pb-12">
        <div className="overflow-hidden rounded-[var(--radius-xl)] border-2 border-roast bg-sand p-2 shadow-[var(--shadow-hard-lg)] sm:p-3">
          <SmartImage
            src={aboutPage.hero.sketchSrc}
            fallbackSrc="/images/hero-storefront.jpg"
            alt={aboutPage.hero.sketchAlt}
            optimizeWidth={1280}
            loading="eager"
            containerClassName="aspect-[16/9] max-h-[520px] w-full rounded-[var(--radius-lg)]"
            className="size-full object-cover"
          />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {aboutPage.stats.map((stat) => (
            <StatPlaque key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>
      </section>

      {/* Owner Quote & Story */}
      <section className="container-page py-12">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="rotate-[-1.5deg] rounded-[var(--radius-xl)] border-2 border-roast bg-white p-3 shadow-[var(--shadow-hard-lg)]">
            <SmartImage
              src={aboutPage.space.secondaryImage.src}
              fallbackSrc="/images/hero-dish-card.jpg"
              alt={aboutPage.space.secondaryImage.alt}
              optimizeWidth={640}
              loading="lazy"
              containerClassName="aspect-[4/4] w-full rounded-[var(--radius-md)]"
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-5">
            <Kicker>From Our Kitchen Table</Kicker>
            <h2 className="display text-[clamp(38px,5vw,58px)] text-roast">
              {aboutPage.owner.heading.prefix}{' '}
              <span className="text-orange-text">{aboutPage.owner.heading.highlight}</span>
            </h2>
            <p className="text-[17px] leading-relaxed font-medium text-muted">
              {aboutPage.owner.narrative}
            </p>

            <blockquote className="rounded-[var(--radius-lg)] border-2 border-roast bg-sand p-6 shadow-[var(--shadow-hard)]">
              <p className="text-[19px] leading-relaxed font-bold text-roast">
                “{aboutPage.owner.quote}”
              </p>
              <footer className="condensed mt-3 text-[15px] text-orange-text">
                — {aboutPage.owner.author}, Founder · Amol Veg Resto
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* 3 Numbered Values */}
      <section className="border-y-2 border-roast bg-sand py-16">
        <div className="container-page">
          <Kicker>What We Stand For</Kicker>
          <h2 className="display mt-2 text-[clamp(36px,5vw,56px)] text-roast">
            Three Promises On Every Plate
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {AMOL_VALUES.map((val) => (
              <div
                key={val.num}
                className="flex flex-col gap-3 rounded-[var(--radius-lg)] border-2 border-roast bg-cream p-6 shadow-[var(--shadow-hard)]"
              >
                <span className="display text-[44px] text-orange-text">{val.num}</span>
                <h3 className="condensed text-[24px] text-roast">{val.title}</h3>
                <p className="text-[15px] leading-relaxed font-medium text-muted">{val.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dining Hall & Amenities */}
      <section className="container-page py-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Kicker>Our Dining Space</Kicker>
            <h2 className="display mt-2 text-[clamp(36px,5vw,56px)] text-roast">
              {aboutPage.space.heading.prefix}{' '}
              <span className="text-orange-text">{aboutPage.space.heading.highlight}</span>
            </h2>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AMENITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="rounded-[var(--radius-lg)] border-2 border-roast bg-cream p-5 shadow-[var(--shadow-hard-sm)]"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-[var(--radius-xs)] border-2 border-roast bg-orange text-roast">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="condensed mt-3 text-[20px] text-roast">{item.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{item.subtitle}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="on-ink mt-14 flex flex-col items-center justify-between gap-6 rounded-[var(--radius-xl)] border-2 border-roast bg-roast p-8 text-center text-cream shadow-[var(--shadow-hard-lg)] md:flex-row md:text-left">
          <div>
            <h2 className="display text-[clamp(32px,4vw,46px)] text-cream">
              {aboutPage.visitCta.heading}
            </h2>
            <p className="mt-2 max-w-[540px] text-[15px] text-on-ink-muted">
              {aboutPage.visitCta.description}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <ButtonAnchor href="/menu/" variant="primary" size="md" iconRight={<ArrowRight aria-hidden />}>
              {aboutPage.visitCta.menuBtnText}
            </ButtonAnchor>
            <ButtonLink to="/contact" variant="cream" size="md" icon={<MapPin aria-hidden />}>
              {aboutPage.visitCta.contactBtnText}
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
