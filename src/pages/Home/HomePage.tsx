import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';
import {
  DEFAULT_REVIEWS,
  KITCHEN_CATEGORIES,
  SIGNATURE_DISHES,
  type KitchenCategory,
  type SignatureDish,
} from '../../data/amolData';
import {
  normalizeHomeShowcase,
  normalizePureVegBanner,
  type HomeShowcaseContent,
} from '../../../websiteContent.config.js';
import { useMediaQuery, useReducedMotion } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { siteConfig } from '../../siteConfig';
import { apiUrl } from '../../utils/api';
import { fetchWithTimeout } from '../../utils/network';
import { HeroScroll } from '../../components/HeroScroll/HeroScroll';
import { SmartImage } from '../../components/ui/SmartImage';
import { ButtonAnchor, ButtonLink } from '../../components/ui/Button';
import { DishCard, PhotoCard, ReviewCard, type PhotoCardItem } from '../../components/ui/Cards';
import { ContinuousMarquee } from '../../components/ui/ContinuousMarquee';
import { DishModal } from '../../components/ui/DishModal';
import { ImageCrossfadeSlider } from '../../components/ui/ImageSlider';
import { Kicker, PureVegBadge, SectionHeading } from '../../components/ui/Display';

const formatPrice = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return `₹${value}`;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text || /undefined|nan/i.test(text)) return '';
    return text;
  }
  return '';
};

function isSpaRouteHref(href: string): boolean {
  const clean = (href || '').trim();
  return clean.startsWith('/') && !clean.startsWith('//') && !clean.startsWith('/menu');
}

function GalleryFeatureCard({
  showcase,
  reduced,
}: {
  showcase: HomeShowcaseContent;
  reduced: boolean;
}) {
  const buttonLink = showcase.buttonLink || '/gallery';
  const buttonLabel = showcase.buttonText || 'View Gallery';

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="on-ink pattern-food-dark flex h-full min-h-[290px] flex-col justify-between rounded-[var(--radius-card)] border border-maroon bg-maroon p-7 text-on-ink shadow-[var(--shadow-card)] transition-shadow duration-200 hov:shadow-[var(--shadow-hover)]"
    >
      <div>
        {showcase.badge.trim() && <PureVegBadge label={showcase.badge.trim()} />}
        <h2 className="display mt-4 text-[32px] leading-[1.06] text-cream">
          {showcase.heading}
        </h2>
        {showcase.subtext.trim() && (
          <p className="mt-2.5 text-[14.5px] leading-relaxed font-normal text-on-ink-muted">
            {showcase.subtext}
          </p>
        )}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {isSpaRouteHref(buttonLink) ? (
          <ButtonLink to={buttonLink} variant="cream" size="sm" iconRight={<ArrowRight aria-hidden />}>
            {buttonLabel}
          </ButtonLink>
        ) : (
          <ButtonAnchor href={buttonLink} variant="cream" size="sm" iconRight={<ArrowRight aria-hidden />}>
            {buttonLabel}
          </ButtonAnchor>
        )}
      </div>
    </motion.div>
  );
}

function KitchenCategoryCard({
  cat,
  isClone = false,
}: {
  cat: KitchenCategory;
  isClone?: boolean;
}) {
  return (
    <a
      href={`/menu/?category=${encodeURIComponent(cat.name)}`}
      tabIndex={isClone ? -1 : undefined}
      draggable={false}
      className="kitchen-marquee-card group flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-latte bg-white shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-[120ms] ease-[var(--ease-out)] hov:-translate-y-0.5 hov:border-brand-orange/45 hov:shadow-[var(--shadow-hover)] prs:scale-[0.97] prs:duration-[80ms]"
    >
      <div className="aspect-[4/3] w-full overflow-hidden border-b border-latte bg-sand">
        <SmartImage
          src={cat.imageSrc}
          alt={cat.alt}
          loading="lazy"
          optimizeWidth={420}
          containerClassName="size-full"
          className="size-full object-cover transition-transform duration-[200ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-1 px-3 py-2.5 text-left sm:px-3.5 sm:py-3">
        <h3 className="line-clamp-2 font-sans text-[13px] leading-snug font-semibold text-roast sm:text-[14px]">
          {cat.name}
        </h3>
        <p className="text-[11.5px] font-normal text-muted sm:text-[12px]">
          {cat.countLabel}
        </p>
      </div>
    </a>
  );
}

function KitchenCategoriesCarousel({
  categories,
  reduced,
}: {
  categories: KitchenCategory[];
  reduced: boolean;
}) {
  return (
    <ContinuousMarquee
      id="kitchen-categories-marquee"
      items={categories}
      getKey={(cat) => cat.id}
      renderItem={(cat, _idx, isClone) => <KitchenCategoryCard cat={cat} isClone={isClone} />}
      ariaLabel="Fresh From Our Kitchen Categories"
      className="relative z-10 mt-10"
      speedPxPerSec={72}
      direction="left"
      reduced={reduced}
    />
  );
}

export function HomePage() {
  const reduced = useReducedMotion();
  const isMobileDeck = useMediaQuery('(max-width: 767px)');
  const sitePayload = usePublicSite('home', siteConfig.seo.homeTitle, siteConfig.seo.homeDescription);
  const [dishes, setDishes] = useState<SignatureDish[]>(
    () => readPublicCache<SignatureDish[]>('popular_dishes') || SIGNATURE_DISHES
  );
  const [kitchenCategories, setKitchenCategories] = useState<KitchenCategory[]>(() => {
    try {
      window.localStorage.removeItem('amol_swr_kitchen_categories');
    } catch { }
    const cached = readPublicCache<KitchenCategory[]>('kitchen_categories_v4');
    return Array.isArray(cached) && cached.length > 0
      ? cached
      : KITCHEN_CATEGORIES;
  });
  const [popularLoaded, setPopularLoaded] = useState(false);
  const [googleReviewHref, setGoogleReviewHref] = useState<string>(
    () => readPublicCache<string>('google_review_href') || siteConfig.testimonials.googleReviewsLink.href
  );
  const [selectedDish, setSelectedDish] = useState<SignatureDish | null>(null);

  const liveContact = sitePayload?.content?.contact || {};
  const homeShowcase = normalizeHomeShowcase(sitePayload?.content?.home_showcase);
  const pureVegBanner = normalizePureVegBanner(sitePayload?.content?.pure_veg_banner);
  const showcasePhotos: PhotoCardItem[] = homeShowcase.items.map((item) => ({
    id: item.id,
    src: item.image_url,
    alt: item.alt_text || item.caption || item.title || 'Amol Veg Resto showcase photo',
    title: item.title,
    caption: item.caption || item.title,
  }));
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
        const [resDishes, resRev, resMenu] = await Promise.all([
          fetchWithTimeout(apiUrl('/api/public/popular-dishes'), { signal: controller.signal }),
          fetchWithTimeout(apiUrl('/api/public/review-config'), { signal: controller.signal }),
          fetchWithTimeout(apiUrl('/api/public/menu/main'), { signal: controller.signal }),
        ]);

        if (resMenu.ok) {
          const menuJson = await resMenu.json();
          if (Array.isArray(menuJson?.categories) && menuJson.categories.length > 0) {
            const countByCat = new Map<string, number>();
            for (const d of Array.isArray(menuJson.dishes) ? menuJson.dishes : []) {
              countByCat.set(d.category_id, (countByCat.get(d.category_id) || 0) + 1);
            }
            const mappedCats: KitchenCategory[] = menuJson.categories.map((c: any) => {
              const cnt = countByCat.get(c.id) || 0;
              const fallback = KITCHEN_CATEGORIES.find(
                (k) => k.id === c.id || k.name.toLowerCase() === String(c.name || '').toLowerCase()
              );
              return {
                id: String(c.id),
                name: String(c.name),
                countLabel: `${cnt} ${cnt === 1 ? 'Dish' : 'Dishes'}`,
                imageSrc: c.image_url || fallback?.imageSrc || '/images/dish-placeholder.svg',
                alt: fallback?.alt || `${c.name} pure vegetarian dishes at Amol Veg Resto`,
              };
            });
            setKitchenCategories(mappedCats);
            writePublicCache('kitchen_categories_v4', mappedCats);
          }
        }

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
      {/* 1. HERO: 153-Frame Scroll-Triggered Feast Reveal */}
      <HeroScroll contactPhone={liveContact.phone} />

      {/* 3. PHOTO STRIP: Continuous Auto-Scroll Marquee on Mobile / Multi-Column Grid on Tablet & Desktop */}
      <section className="overflow-x-clip bg-cream py-16 sm:py-22" id="photo-showcase">
        {isMobileDeck ? (
          <>
            {showcasePhotos.length >= 2 && (
              <div className="mb-6">
                <ContinuousMarquee
                  id="home-showcase-marquee"
                  ariaLabel="Dine-In & Gallery showcase"
                  items={showcasePhotos}
                  speedPxPerSec={42}
                  reduced={reduced}
                  itemClassName="w-[260px] shrink-0"
                  getKey={(photo) => photo.id}
                  renderItem={(photo, _idx, isClone) => (
                    <div aria-hidden={isClone || undefined} className="h-full">
                      <PhotoCard photo={photo} className="flex h-full flex-col" />
                    </div>
                  )}
                />
              </div>
            )}
            <div className="container-page">
              {showcasePhotos.length === 1 && (
                <div className="mx-auto mb-6 max-w-[340px]">
                  <PhotoCard photo={showcasePhotos[0]} className="flex flex-col" />
                </div>
              )}
              <GalleryFeatureCard showcase={homeShowcase} reduced={reduced} />
            </div>
          </>
        ) : (
          <div className="container-page">
            {showcasePhotos.length === 0 ? (
              <div className="mx-auto max-w-2xl">
                <GalleryFeatureCard showcase={homeShowcase} reduced={reduced} />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-stretch">
                {showcasePhotos.map((photo) => (
                  <PhotoCard key={photo.id} photo={photo} className="flex flex-col" />
                ))}
                <GalleryFeatureCard showcase={homeShowcase} reduced={reduced} />
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. DIGITAL MENU BANNER: Logo Maroon-Brown Band with Restored Sawtooth Zigzag & Food Pattern */}
      <section
        id="digital-menu-banner"
        className="on-ink zigzag pattern-food-dark relative overflow-hidden bg-maroon py-20 text-on-ink sm:py-28"
        style={{ ['--zigzag' as string]: 'var(--ds-bg-canvas)' }}
      >
        <div className="container-page relative z-10 flex flex-col items-center text-center">
          <SectionHeading
            on="dark"
            kicker="Live Digital Menu"
            title="280+ Pure Veg Delicacies"
            subtitle="Fast Food, Crispy Starters, Indo-Chinese Wok, Solapuri & North Indian Mains, Fresh Rotis, and Cold Beverages — browse live prices anytime."
          />

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonAnchor
              href="/menu/"
              variant="cream"
              size="lg"
              iconRight={<ArrowRight aria-hidden />}
            >
              Open Full Menu
            </ButtonAnchor>
            <ButtonLink
              to="/about"
              variant="outline-light"
              size="lg"
            >
              Our 1990 Story
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 5. TOP PICKS / SIGNATURE DISHES (Synced with Admin Popular Dishes API) */}
      <section className="overflow-hidden bg-cream py-18 sm:py-24" id="popular-dishes">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              align="left"
              kicker="House Favourites"
              title={
                <>
                  {popularHeader.prefix}{' '}
                  <span className="text-brand-orange-ink">{popularHeader.highlight}</span>
                </>
              }
              subtitle={popularHeader.subtitle}
            />
            <ButtonAnchor href="/menu/" variant="outline" size="md" iconRight={<ArrowRight aria-hidden />}>
              All 280+ Dishes
            </ButtonAnchor>
          </div>

          {popularLoaded && dishes.length === 0 && (
            <div className="mt-8 rounded-[var(--radius-card)] border border-latte bg-white p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[16px] font-medium text-roast">Explore our full 280+ dishes on the live menu</p>
            </div>
          )}
        </div>

        {!(popularLoaded && dishes.length === 0) && (
          <ContinuousMarquee
            id="popular-dishes-marquee"
            items={dishes}
            getKey={(dish) => dish.id}
            renderItem={(dish, _idx, isClone) => (
              <DishCard dish={dish} onSelect={setSelectedDish} isClone={isClone} />
            )}
            ariaLabel="Our Popular Dishes"
            className="mt-10"
            itemClassName="w-[248px] sm:w-[278px]"
            speedPxPerSec={46}
            direction="left"
            reduced={reduced}
          />
        )}
      </section>

      {/* 6. MENU CATEGORIES ENDLESS CAROUSEL (All 23 Categories, Right-to-Left Loop) */}
      <section className="relative scroll-mt-16 overflow-hidden border-y border-latte bg-sand py-18 sm:py-24" id="kitchen-craft">
        <div className="container-page relative z-10">
          <SectionHeading
            kicker="Hot & Cold Craft"
            title="Fresh From Our Kitchen"
            subtitle="Explore pure vegetarian categories prepared fresh to order — from grill sandwiches and pizzas to tandoori starters, Chinese wok, rich paneer mains, and thick cold coffee."
          />
        </div>

        <KitchenCategoriesCarousel categories={kitchenCategories} reduced={reduced} />

        <div className="container-page relative z-10 mt-10 flex justify-center">
          <ButtonAnchor href="/menu/" variant="primary" size="md" iconRight={<ArrowRight aria-hidden />}>
            Browse All Categories
          </ButtonAnchor>
        </div>
      </section>

      {/* 7. PURE VEG DINING FEATURE */}
      <section className="bg-cream py-18 sm:py-24" id="pure-veg-dining">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
          <div className="flex flex-col items-start text-left">
            {pureVegBanner.eyebrow.trim() && (
              <div className="flex items-center gap-3.5">
                <span className="eyebrow text-brand-orange-ink">
                  {pureVegBanner.eyebrow}
                </span>
                <span className="h-[1px] w-10 bg-brand-orange" aria-hidden="true" />
              </div>
            )}

            <h2 className="display mt-5 text-[clamp(36px,4.8vw,58px)] leading-[1.06] text-roast">
              {pureVegBanner.headingLine1}
              {(pureVegBanner.headingLine2Prefix.trim() || pureVegBanner.headingHighlight.trim()) && (
                <>
                  <br />
                  {pureVegBanner.headingLine2Prefix}{' '}
                  {pureVegBanner.headingHighlight.trim() && (
                    <span className="text-brand-orange-ink">{pureVegBanner.headingHighlight}</span>
                  )}
                </>
              )}
            </h2>

            {pureVegBanner.description.trim() && (
              <p className="mt-5 max-w-[400px] text-[16px] leading-relaxed font-normal text-muted">
                {pureVegBanner.description}
              </p>
            )}

            {isSpaRouteHref(pureVegBanner.buttonLink) ? (
              <ButtonLink
                to={pureVegBanner.buttonLink}
                variant="primary"
                size="md"
                iconRight={<ArrowRight className="size-4" aria-hidden />}
                className="mt-7"
              >
                {pureVegBanner.buttonText}
              </ButtonLink>
            ) : (
              <a
                href={pureVegBanner.buttonLink || '/menu/'}
                className="on-ink round mt-7 inline-flex h-12 items-center gap-2.5 rounded-full border border-maroon bg-maroon px-7 text-[14.5px] font-medium text-on-ink shadow-[var(--shadow-card)] transition-[transform,background-color,box-shadow] duration-[120ms] ease-[var(--ease-out)] hov:-translate-y-0.5 hov:bg-maroon-hover hov:shadow-[var(--shadow-hover)] prs:scale-[0.97] prs:duration-[80ms]"
              >
                <span>{pureVegBanner.buttonText}</span>
                <ArrowRight className="size-4" aria-hidden />
              </a>
            )}
          </div>

          <ImageCrossfadeSlider
            slides={pureVegBanner.images}
            fallbackUrl={pureVegBanner.fallbackImageUrl}
            fallbackAlt="Steaming rich Paneer Butter Masala curry served in a hammered copper handi at Amol Veg Resto"
            ariaLabel={`${pureVegBanner.headingLine1} showcase`}
            intervalMs={3200}
            optimizeWidth={900}
            loading="lazy"
            aspectClassName="aspect-[4/3.35] w-full"
            className="rounded-[var(--radius-xl)] border border-latte shadow-[var(--shadow-hover)]"
            reduced={reduced}
          />
        </div>
      </section>

      {/* 8. REVIEWS: Full-Width Continuous Guest Reviews Marquee + Direct Review CTA */}
      <section className="overflow-hidden border-t border-latte bg-sand py-18 sm:py-24" id="testimonials">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <Kicker>Trusted In Solapur</Kicker>
              <h2 className="display mt-3 text-[clamp(36px,5vw,56px)] text-roast">
                What Our Guests Say
              </h2>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-latte bg-white px-4 py-1.5 shadow-[var(--shadow-xs)]">
                <Star className="size-4 fill-brand-orange text-brand-orange" aria-hidden />
                <span className="text-[13.5px] font-medium text-roast">
                  {siteConfig.testimonials.rating.scoreText} · {siteConfig.testimonials.rating.reviewCount}
                </span>
              </div>

              <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed font-normal text-muted">
                Families across Solapur and travellers passing through count on our clean AC dining hall, consistent masala warmth, and honest prices.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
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
                variant="cream"
                size="md"
                iconRight={<ExternalLink aria-hidden />}
              >
                Google Maps Reviews
              </ButtonAnchor>
            </div>
          </div>
        </div>

        <ContinuousMarquee
          id="testimonials-marquee"
          items={DEFAULT_REVIEWS}
          getKey={(rev) => rev.id}
          renderItem={(rev) => <ReviewCard review={rev} />}
          ariaLabel="Guest reviews and testimonials"
          className="mt-10"
          itemClassName="w-[295px] sm:w-[360px]"
          speedPxPerSec={38}
          direction="right"
          reduced={reduced}
        />
      </section>

      {/* 9. VISIT US CTA BANNER */}
      <section className="relative overflow-hidden border-t border-latte bg-cream py-20 sm:py-24">
        <div className="container-page relative z-10 flex flex-col items-center text-center">
          <Kicker>Visit Us Today</Kicker>
          <h2 className="display mt-3 max-w-[15ch] text-[clamp(38px,5.8vw,64px)] text-roast">
            Drop By For Lunch Or Order Ahead
          </h2>
          <p className="mt-4 max-w-[540px] text-[16px] leading-relaxed font-normal text-muted">
            {visitUsAddress}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <ButtonAnchor href="/menu/" variant="primary" size="lg" iconRight={<ArrowRight aria-hidden />}>
              Explore Menu
            </ButtonAnchor>
            <ButtonAnchor
              href={mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="cream"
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
