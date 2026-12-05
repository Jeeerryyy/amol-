import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';
import {
  DEFAULT_REVIEWS,
  KITCHEN_CATEGORIES,
  PHOTO_STRIP_ITEMS,
  SIGNATURE_DISHES,
  type ShowcasePhoto,
  type SignatureDish,
} from '../../data/amolData';
import { useMediaQuery, useReducedMotion } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { siteConfig } from '../../siteConfig';
import { apiUrl } from '../../utils/api';
import { fetchWithTimeout } from '../../utils/network';
import { SmartImage } from '../../components/ui/SmartImage';
import { HeroScroll } from '../../components/HeroScroll/HeroScroll';
import { ButtonAnchor, ButtonLink } from '../../components/ui/Button';
import { DishCard, PhotoCard, ReviewStack, StackedCardCarousel } from '../../components/ui/Cards';
import { DishModal } from '../../components/ui/DishModal';
import { Kicker, PureVegBadge, SectionHeading } from '../../components/ui/Display';
import {
  Cloud,
  CoffeeCupDoodle,
  DosaDoodle,
  FriesDoodle,
  HandiDoodle,
  VegBurgerDoodle,
  WavyRibbon,
} from '../../components/ui/Doodles';

const formatPrice = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return `₹${value}`;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text || /undefined|nan/i.test(text)) return '';
    return text;
  }
  return '';
};

type StripDeckItem = { kind: 'photo'; photo: ShowcasePhoto } | { kind: 'gallery' };

const STRIP_DECK_ITEMS: StripDeckItem[] = [
  ...PHOTO_STRIP_ITEMS.map((photo): StripDeckItem => ({ kind: 'photo', photo })),
  { kind: 'gallery' },
];

function GalleryFeatureCard({ stacked = false, reduced }: { stacked?: boolean; reduced: boolean }) {
  return (
    <motion.div
      whileHover={stacked || reduced ? undefined : { rotate: 0, scale: 1.03, y: -4 }}
      transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
      className={
        stacked
          ? 'flex h-[385px] flex-col justify-between rounded-[var(--radius-lg)] border-2 border-roast bg-orange p-6 text-roast shadow-[var(--shadow-hard)]'
          : 'flex h-full min-h-[290px] rotate-[1.5deg] flex-col justify-between rounded-[var(--radius-lg)] border-2 border-roast bg-orange p-6 text-roast shadow-[var(--shadow-hard)] sm:rotate-[2.2deg]'
      }
    >
      <div>
        <PureVegBadge label="Dine-In & Gallery" />
        <h2 className="display mt-4 text-[34px] leading-[0.95]">
          Inside Our Kitchen &amp; Hall
        </h2>
        <p className="mt-2.5 text-[15px] leading-snug font-semibold text-roast/90">
          Real plates from Sakhar Peth, crisp tandoori spreads, and spotless AC dining.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <ButtonLink to="/gallery" variant="dark" size="sm" iconRight={<ArrowRight aria-hidden />}>
          View Gallery
        </ButtonLink>
      </div>
    </motion.div>
  );
}

export function HomePage() {
  const reduced = useReducedMotion();
  const isMobileDeck = useMediaQuery('(max-width: 767px)');
  const sitePayload = usePublicSite('home', siteConfig.seo.homeTitle, siteConfig.seo.homeDescription);
  const [dishes, setDishes] = useState<SignatureDish[]>(
    () => readPublicCache<SignatureDish[]>('popular_dishes') || SIGNATURE_DISHES
  );
  const [popularLoaded, setPopularLoaded] = useState(false);
  const [googleReviewHref, setGoogleReviewHref] = useState<string>(
    () => readPublicCache<string>('google_review_href') || siteConfig.testimonials.googleReviewsLink.href
  );
  const [selectedDish, setSelectedDish] = useState<SignatureDish | null>(null);

  const liveContact = sitePayload?.content?.contact || {};
  const popHeader = sitePayload?.content?.popular_header;
  const popularHeader = {
    prefix: popHeader?.prefix ?? siteConfig.popularDishes.heading.prefix,
    highlight: popHeader?.highlight ?? siteConfig.popularDishes.heading.highlight,
    subtitle: popHeader?.subtitle ?? siteConfig.popularDishes.subtitle,
  };
  const visitUsAddress = liveContact.address || siteConfig.footer.visitUs.address;
  const mapsDirectionsUrl = liveContact.maps_url || siteConfig.seo.googleMapsUrl;

  useEffect(() => {
    const controller = new AbortController();

    const loadLive = async () => {
      try {
        const [resDishes, resRev] = await Promise.all([
          fetchWithTimeout(apiUrl('/api/public/popular-dishes'), { signal: controller.signal }),
          fetchWithTimeout(apiUrl('/api/public/review-config'), { signal: controller.signal }),
        ]);

        if (resDishes.ok) {
          const data = await resDishes.json();
          if (Array.isArray(data)) {
            const mapped: SignatureDish[] = data.slice(0, 12).map((d, idx) => ({
              id: String(d.id || `live-${idx}`),
              title: d.title || d.name || `Special Dish ${idx + 1}`,
              description: d.description || 'Freshly prepared pure vegetarian house speciality.',
              price: formatPrice(d.price),
              category: d.category_name || SIGNATURE_DISHES[idx]?.category || 'House Special',
              badge: SIGNATURE_DISHES[idx]?.badge || 'Chef Pick',
              imageSrc: d.image_url || d.imageSrc || SIGNATURE_DISHES[idx]?.imageSrc,
            }));
            setDishes(mapped);
            writePublicCache('popular_dishes', mapped);
            setPopularLoaded(true);
          }
        }

        if (resRev.ok) {
          const rev = await resRev.json();
          if (rev?.googleReviewUrl) {
            setGoogleReviewHref(rev.googleReviewUrl);
            writePublicCache('google_review_href', rev.googleReviewUrl);
          }
        }
      } catch {
        // Keep bundled SIGNATURE_DISHES / SWR cache cleanly on network failure
      }
    };

    loadLive();
    return () => controller.abort();
  }, []);

  return (
    <>
      {/* 1. HERO: 125-Frame Scroll-Triggered Feast Reveal */}
      <HeroScroll />

      {/* 3. PHOTO STRIP: Stacked 1-on-1 Deck on Mobile / 4-Up Grid on Tablet & Desktop */}
      <section className="overflow-x-clip bg-cream py-14 sm:py-20" id="photo-showcase">
        <div className="container-page">
          {isMobileDeck ? (
            <StackedCardCarousel
              id="mobile-photo-carousel"
              ariaLabel="Kitchen and Ambience highlights"
              items={STRIP_DECK_ITEMS}
              backCardBg="bg-sand"
              getKey={(item) => (item.kind === 'photo' ? item.photo.id : 'gallery-feature')}
              renderCard={(item) =>
                item.kind === 'photo' ? (
                  <PhotoCard
                    photo={item.photo}
                    stacked
                    className="flex h-[385px] flex-col justify-between"
                  />
                ) : (
                  <GalleryFeatureCard stacked reduced={reduced} />
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
              {PHOTO_STRIP_ITEMS.map((photo) => (
                <PhotoCard key={photo.id} photo={photo} />
              ))}

              <GalleryFeatureCard reduced={reduced} />
            </div>
          )}
        </div>
      </section>

      {/* 4. DIGITAL MENU BANNER: Zigzag Deep Roast Poster Band */}
      <section
        id="digital-menu-banner"
        className="zigzag on-ink doodles-dark relative overflow-hidden bg-roast py-18 text-cream sm:py-24"
        style={{ '--zigzag': 'var(--color-cream)' } as React.CSSProperties}
      >
        <DosaDoodle className="pointer-events-none absolute top-10 left-[5%] hidden size-16 -rotate-12 text-cream/15 lg:block" />
        <VegBurgerDoodle className="pointer-events-none absolute right-[6%] bottom-10 hidden size-16 rotate-12 text-cream/15 lg:block" />
        <FriesDoodle className="pointer-events-none absolute bottom-12 left-[9%] hidden size-14 rotate-6 text-cream/12 xl:block" />
        <HandiDoodle className="pointer-events-none absolute top-12 right-[10%] hidden size-14 -rotate-6 text-cream/12 xl:block" />
        <CoffeeCupDoodle className="pointer-events-none absolute top-1/2 left-[2%] hidden size-12 -translate-y-1/2 text-cream/10 xl:block" />

        <div className="container-page relative z-10 flex flex-col items-center text-center">
          <SectionHeading
            on="dark"
            kicker="Live Digital Menu"
            title={
              <span className="hero-poster-on-dark">
                280+ Pure Veg Delicacies
              </span>
            }
            subtitle="Fast Food, Crispy Starters, Indo-Chinese Wok, Solapuri & North Indian Mains, Fresh Rotis, and Cold Beverages — browse live prices anytime."
          />

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonAnchor
              href="/menu/"
              variant="primary"
              size="lg"
              iconRight={<ArrowRight aria-hidden />}
            >
              Open Full Menu
            </ButtonAnchor>
            <ButtonLink to="/about" variant="cream" size="lg">
              Our 1990 Story
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 5. TOP PICKS / SIGNATURE DISHES (Synced with Admin Popular Dishes API) */}
      <section className="bg-cream py-20 sm:py-24" id="popular-dishes">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              align="left"
              kicker="House Favourites"
              title={
                <>
                  {popularHeader.prefix}{' '}
                  <span className="text-orange-text">{popularHeader.highlight}</span>
                </>
              }
              subtitle={popularHeader.subtitle}
            />
            <ButtonAnchor href="/menu/" variant="outline" size="md" iconRight={<ArrowRight aria-hidden />}>
              All 280+ Dishes
            </ButtonAnchor>
          </div>

          {popularLoaded && dishes.length === 0 ? (
            <div className="mt-8 rounded-[var(--radius-lg)] border-2 border-roast bg-sand p-8 text-center">
              <p className="condensed text-[18px] text-roast">Explore our full 280+ dishes on the live menu</p>
            </div>
          ) : isMobileDeck ? (
            <StackedCardCarousel
              id="mobile-dishes-carousel"
              ariaLabel="Our Popular Dishes"
              items={dishes}
              backCardBg="bg-sand"
              className="mt-8"
              getKey={(dish) => dish.id}
              renderCard={(dish) => (
                <div className="h-[355px]">
                  <DishCard dish={dish} onSelect={setSelectedDish} />
                </div>
              )}
            />
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {dishes.map((dish) => (
                <DishCard key={dish.id} dish={dish} onSelect={setSelectedDish} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. MENU CATEGORIES GRID: Compact Square Category Boxes with Authentic Dish Imagery */}
      <section className="relative scroll-mt-16 overflow-hidden bg-sand py-20 sm:py-24" id="kitchen-craft">
        <WavyRibbon className="pointer-events-none absolute inset-x-0 top-1/2 h-[340px] w-full -translate-y-1/2 opacity-75 sm:h-[420px]" />

        <div className="container-page relative z-10">
          <SectionHeading
            kicker="Hot & Cold Craft"
            title="Fresh From Our Kitchen"
            subtitle="Explore pure vegetarian categories prepared fresh to order — from grill sandwiches and pizzas to tandoori starters, Chinese wok, rich paneer mains, and thick cold coffee."
          />

          <div className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
            {KITCHEN_CATEGORIES.map((cat) => (
              <a
                key={cat.id}
                href={`/menu/?category=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col overflow-hidden rounded-[var(--radius-md)] border-2 border-roast bg-cream shadow-[var(--shadow-hard-sm)] transition-[transform,box-shadow] duration-150 hov:-translate-y-1 hov:shadow-[var(--shadow-hard)]"
              >
                <div className="aspect-square w-full overflow-hidden border-b-2 border-roast bg-sand">
                  <SmartImage
                    src={cat.imageSrc}
                    alt={cat.alt}
                    loading="lazy"
                    optimizeWidth={320}
                    containerClassName="size-full"
                    className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.07]"
                  />
                </div>
                <div className="flex flex-1 flex-col items-center justify-center px-1.5 py-2 text-center sm:px-2 sm:py-3">
                  <h3 className="text-[11.5px] leading-tight font-bold text-roast sm:text-[13.5px]">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-[10px] font-medium text-mocha sm:text-[11px]">
                    {cat.countLabel}
                  </p>
                </div>
              </a>
            ))}
          </div>

          <div className="mt-9 flex justify-center">
            <ButtonAnchor href="/menu/" variant="dark" size="md" iconRight={<ArrowRight aria-hidden />}>
              Browse All 24 Categories
            </ButtonAnchor>
          </div>
        </div>
      </section>

      {/* 7. PURE VEG DINING FEATURE: Editorial Asymmetric Handi Spotlight */}
      <section className="bg-cream py-20 sm:py-24" id="pure-veg-dining">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
          <div className="flex flex-col items-start text-left">
            <div className="flex items-center gap-3.5">
              <span className="text-[11px] font-bold tracking-[0.22em] text-roast uppercase sm:text-[12px]">
                Amol Veg Resto
              </span>
              <span className="h-[1.5px] w-11 bg-orange-text/75" aria-hidden="true" />
            </div>

            <h2
              style={{ fontFamily: 'var(--font-serif-editorial)' }}
              className="mt-5 text-[clamp(38px,5vw,64px)] leading-[1.06] font-bold tracking-[-0.02em] text-roast"
            >
              Pure Veg Dining
              <br />
              in <span className="text-orange-text">Solapur</span>
            </h2>

            <p className="mt-5 max-w-[390px] text-[16px] leading-[1.65] font-medium text-mocha">
              A variety of delicious vegetarian dishes, freshly prepared and served with care.
            </p>

            <a
              href="/menu/"
              className="round mt-7 inline-flex h-12 items-center gap-2.5 rounded-[10px] bg-orange-text px-7 text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_8px_22px_rgba(42,23,16,0.16)] transition-[transform,background-color] duration-150 hov:-translate-y-0.5 hov:bg-espresso"
            >
              <span>View Menu</span>
              <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>

          <div className="round aspect-[4/3.45] w-full overflow-hidden rounded-tl-[110px] rounded-tr-[18px] rounded-br-[18px] rounded-bl-[110px] bg-espresso shadow-[0_22px_48px_rgba(42,23,16,0.14)] sm:rounded-tl-[165px] sm:rounded-tr-[22px] sm:rounded-br-[22px] sm:rounded-bl-[165px]">
            <SmartImage
              src="/images/hero-dish-card.jpg"
              alt="Steaming rich Paneer Butter Masala curry served in a hammered copper handi at Amol Veg Resto"
              loading="lazy"
              optimizeWidth={720}
              containerClassName="size-full"
              className="size-full object-cover object-center transition-transform duration-500 ease-out hov:scale-[1.03]"
            />
          </div>
        </div>
      </section>

      {/* 8. REVIEWS: Stacked Interactive Deck + Direct AI Review Builder Link */}
      <section className="border-t-2 border-roast bg-sand py-20 sm:py-24" id="testimonials">
        <div className="container-page grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <Kicker>Trusted In Solapur</Kicker>
            <h2 className="display mt-3 text-[clamp(42px,5.5vw,68px)] text-roast">
              What Our Guests Say
            </h2>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-roast bg-cream px-4 py-1.5 shadow-[var(--shadow-hard-sm)]">
              <Star className="size-4 fill-[#F5B31B] text-roast" aria-hidden />
              <span className="condensed text-[15px] text-roast">
                {siteConfig.testimonials.rating.scoreText} · {siteConfig.testimonials.rating.reviewCount}
              </span>
            </div>

            <p className="mt-4 max-w-[460px] text-[16px] leading-relaxed font-medium text-muted">
              Families across Sakhar Peth and travellers passing through Solapur count on our clean AC dining hall, consistent masala warmth, and honest prices.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonAnchor
                href="/review"
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="md"
                icon={<Star aria-hidden />}
              >
                Write a Review
              </ButtonAnchor>
              <ButtonAnchor
                href={googleReviewHref}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                size="md"
                iconRight={<ExternalLink aria-hidden />}
              >
                Google Maps Reviews
              </ButtonAnchor>
            </div>
          </div>

          <ReviewStack reviews={DEFAULT_REVIEWS} />
        </div>
      </section>

      {/* 9. VISIT US CTA BANNER */}
      <section className="relative overflow-hidden border-t-2 border-roast bg-cream pt-16 pb-20 sm:pt-20 sm:pb-24">
        <Cloud className="pointer-events-none absolute top-6 left-[4%] hidden w-28 lg:block" />
        <Cloud className="pointer-events-none absolute top-10 right-[5%] hidden w-24 lg:block" />

        <div className="container-page relative z-10 flex flex-col items-center text-center">
          <h2 className="display max-w-[14ch] text-[clamp(44px,6.5vw,84px)] text-roast">
            Hungry Now? Drop By Or Order Ahead
          </h2>
          <p className="mt-4 max-w-[540px] text-[16px] leading-relaxed font-medium text-muted">
            {visitUsAddress}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <ButtonAnchor href="/menu/" variant="primary" size="lg" iconRight={<ArrowRight aria-hidden />}>
              Explore Menu
            </ButtonAnchor>
            <ButtonAnchor
              href={mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="dark"
              size="lg"
              icon={<MapPin aria-hidden />}
            >
              Directions on Google Maps
            </ButtonAnchor>
          </div>
        </div>
      </section>

      <DishModal dish={selectedDish} onClose={() => setSelectedDish(null)} />
    </>
  );
}

export default HomePage;
