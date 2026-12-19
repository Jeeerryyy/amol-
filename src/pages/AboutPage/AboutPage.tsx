import { useEffect } from 'react';
import { ArrowRight, MapPin, ShoppingBag, Sparkles, Users, Wind } from 'lucide-react';
import { AMOL_VALUES } from '../../data/amolData';
import {
  normalizeAboutHero,
  normalizeAboutStory,
} from '../../../websiteContent.config.js';
import { siteConfig } from '../../siteConfig';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonAnchor, ButtonLink } from '../../components/ui/Button';
import { StatPlaque } from '../../components/ui/Cards';
import { Kicker, PageHero } from '../../components/ui/Display';
import { ImageCrossfadeSlider } from '../../components/ui/ImageSlider';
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
  const sitePayload = usePublicSite('about', 'About Us');
  const { aboutPage } = siteConfig;
  const aboutHero = normalizeAboutHero(sitePayload?.content?.about_hero);
  const aboutStory = normalizeAboutStory(sitePayload?.content?.about_story);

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
            <ButtonAnchor href="/menu/" variant="cream" size="md" iconRight={<ArrowRight aria-hidden />}>
              Explore Full Menu
            </ButtonAnchor>
            <ButtonLink
              to="/contact"
              variant="outline-light"
              size="md"
            >
              Contact &amp; Call
            </ButtonLink>
          </>
        }
      />

      {/* Branch Hero Slider + Stats */}
      <section className="container-page pt-16 pb-12" id="about-hero-slider">
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-latte bg-white p-2 shadow-[var(--shadow-card)] sm:p-3">
          <ImageCrossfadeSlider
            slides={aboutHero.slides}
            fallbackUrl={aboutHero.fallbackImageUrl}
            fallbackAlt={aboutPage.hero.sketchAlt}
            intervalMs={aboutHero.intervalMs}
            showCaption
            ariaLabel="Amol Veg Resto branch gallery"
            optimizeWidth={1280}
            loading="eager"
            aspectClassName="aspect-[16/9] max-h-[520px] w-full"
            className="rounded-[var(--radius-md)] shadow-none"
          />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
          {aboutPage.stats.map((stat) => (
            <StatPlaque key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>
      </section>

      {/* Owner Quote & Story */}
      <section className="container-page py-14" id="about-our-story">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-latte bg-white p-2.5 shadow-[var(--shadow-hover)]">
            <SmartImage
              src={aboutStory.image_url || aboutStory.fallbackImageUrl}
              fallbackSrc={aboutStory.fallbackImageUrl || '/images/hero-dish-card.jpg'}
              alt={aboutStory.alt_text || aboutPage.space.secondaryImage.alt}
              optimizeWidth={640}
              loading="lazy"
              containerClassName="aspect-[4/4] w-full rounded-[var(--radius-md)]"
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-5">
            {aboutStory.eyebrow.trim() && <Kicker>{aboutStory.eyebrow}</Kicker>}
            <h2 className="display text-[clamp(36px,4.8vw,54px)] text-roast">
              {aboutStory.headingPrefix}{' '}
              {aboutStory.headingHighlight.trim() && (
                <span className="text-brand-orange-ink">{aboutStory.headingHighlight}</span>
              )}
            </h2>
            <p className="text-[16px] leading-relaxed font-normal text-muted">
              {aboutStory.narrative}
            </p>

            {aboutStory.quote.trim() && (
              <blockquote className="rounded-[var(--radius-card)] border border-latte bg-white p-6 shadow-[var(--shadow-card)]">
                <p className="font-serif text-[20px] leading-relaxed font-medium text-roast sm:text-[22px]">
                  “{aboutStory.quote}”
                </p>
                {(aboutStory.author.trim() || aboutStory.authorRole.trim()) && (
                  <footer className="eyebrow mt-3 text-brand-orange-ink">
                    — {[aboutStory.author.trim(), aboutStory.authorRole.trim()].filter(Boolean).join(', ')}
                  </footer>
                )}
              </blockquote>
            )}
          </div>
        </div>
      </section>

      {/* 3 Numbered Values */}
      <section className="border-y border-latte bg-sand py-18">
        <div className="container-page">
          <Kicker>What We Stand For</Kicker>
          <h2 className="display mt-2 text-[clamp(34px,4.5vw,52px)] text-roast">
            Three Promises On Every Plate
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {AMOL_VALUES.map((val) => (
              <div
                key={val.num}
                className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-latte bg-white p-6 shadow-[var(--shadow-card)]"
              >
                <span className="display text-[40px] text-brand-orange-ink">{val.num}</span>
                <h3 className="font-serif text-[23px] font-semibold text-roast">{val.title}</h3>
                <p className="text-[14.5px] leading-relaxed font-normal text-muted">{val.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dining Hall & Amenities */}
      <section className="container-page py-18">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Kicker>Our Dining Space</Kicker>
            <h2 className="display mt-2 text-[clamp(34px,4.5vw,52px)] text-roast">
              {aboutPage.space.heading.prefix}{' '}
              <span className="text-brand-orange-ink">{aboutPage.space.heading.highlight}</span>
            </h2>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AMENITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="rounded-[var(--radius-card)] border border-latte bg-white p-6 shadow-[var(--shadow-card)]"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] border border-latte bg-cream text-maroon">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-serif text-[21px] font-semibold text-roast">{item.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{item.subtitle}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="on-ink pattern-food-dark mt-14 flex flex-col items-center justify-between gap-6 rounded-[var(--radius-lg)] border border-maroon bg-maroon p-8 text-center text-on-ink shadow-[var(--shadow-card)] md:flex-row md:p-10 md:text-left">
          <div>
            <h2 className="display text-[clamp(30px,3.8vw,44px)] text-cream">
              {aboutPage.visitCta.heading}
            </h2>
            <p className="mt-2 max-w-[540px] text-[15px] text-on-ink-muted">
              {aboutPage.visitCta.description}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <ButtonAnchor href="/menu/" variant="cream" size="md" iconRight={<ArrowRight aria-hidden />}>
              {aboutPage.visitCta.menuBtnText}
            </ButtonAnchor>
            <ButtonLink
              to="/contact"
              variant="outline-light"
              size="md"
              icon={<MapPin aria-hidden />}
            >
              {aboutPage.visitCta.contactBtnText}
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
