import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';
import {
  DEFAULT_REVIEWS,
  KITCHEN_CATEGORIES,
  PHOTO_STRIP_ITEMS,
  SIGNATURE_DISHES,
  type KitchenCategory,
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
      whileHover={stacked || reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={
        stacked
          ? 'on-ink pattern-food-dark flex h-[385px] flex-col justify-between rounded-[var(--radius-card)] border border-maroon bg-maroon p-7 text-on-ink shadow-[var(--shadow-card)]'
          : 'on-ink pattern-food-dark flex h-full min-h-[290px] flex-col justify-between rounded-[var(--radius-card)] border border-maroon bg-maroon p-7 text-on-ink shadow-[var(--shadow-card)] transition-shadow duration-200 hov:shadow-[var(--shadow-hover)]'
      }
    >
      <div>
        <PureVegBadge label="Dine-In & Gallery" />
        <h2 className="display mt-4 text-[32px] leading-[1.06] text-cream">
          Inside Our Kitchen &amp; Hall
        </h2>
        <p className="mt-2.5 text-[14.5px] leading-relaxed font-normal text-on-ink-muted">
          Real plates from Sakhar Peth, crisp tandoori spreads, and spotless AC dining.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <ButtonLink to="/gallery" variant="cream" size="sm" iconRight={<ArrowRight aria-hidden />}>
          View Gallery
        </ButtonLink>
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
      className="kitchen-marquee-card group flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-latte bg-white shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-[120ms] ease-[var(--ease-out)] hov:-translate-y-0.5 hov:border-brand-orange/45 hov:shadow-[var(--shadow-hover)] prs:scale-[0.97] prs:duration-[80ms]"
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

const CAROUSEL_RESUME_DELAY_MS = 2000;
const CAROUSEL_LOOP_DURATION_S = 50;
const CAROUSEL_DRAG_THRESHOLD_PX = 5;

function wrapOffset(value: number, loopWidth: number): number {
  if (loopWidth <= 0) return 0;
  return ((value % loopWidth) + loopWidth) % loopWidth;
}

function KitchenCategoriesCarousel({
  categories,
  reduced,
}: {
  categories: KitchenCategory[];
  reduced: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const primaryGroupRef = useRef<HTMLDivElement>(null);

  const offsetRef = useRef<number>(0);
  const loopWidthRef = useRef<number>(0);
  const pauseStateRef = useRef({ hover: false, hold: false, focus: false, hidden: false });
  const resumeAtRef = useRef<number>(0);
  const suppressClickRef = useRef<boolean>(false);
  const suppressResetTimerRef = useRef<number | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const applyTransform = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transform = `translate3d(${-offsetRef.current.toFixed(2)}px, 0, 0)`;
  }, []);

  const scheduleSuppressClear = useCallback(() => {
    if (suppressResetTimerRef.current !== null) {
      window.clearTimeout(suppressResetTimerRef.current);
    }
    suppressResetTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressResetTimerRef.current = null;
    }, 140);
  }, []);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      if (suppressResetTimerRef.current !== null) {
        window.clearTimeout(suppressResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const primary = primaryGroupRef.current;
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!primary || !track || !viewport) return;

    if (reduced) {
      offsetRef.current = 0;
      loopWidthRef.current = 0;
      track.style.transform = '';
      return;
    }

    const updateMetrics = () => {
      const w = primary.getBoundingClientRect().width;
      if (w > 0) {
        loopWidthRef.current = w;
        offsetRef.current = wrapOffset(offsetRef.current, w);
        applyTransform();
      }
    };

    updateMetrics();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(updateMetrics) : null;
    ro?.observe(primary);
    window.addEventListener('resize', updateMetrics, { passive: true });

    const onVisibilityChange = () => {
      pauseStateRef.current.hidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Non-passive horizontal trackpad swipe support while letting vertical page scroll pass freely
    const onWheel = (e: WheelEvent) => {
      const lw = loopWidthRef.current;
      if (lw <= 0) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
        e.preventDefault();
        offsetRef.current = wrapOffset(offsetRef.current + e.deltaX, lw);
        applyTransform();
        resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
      }
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const p = pauseStateRef.current;
      const lw = loopWidthRef.current;
      if (!p.hover && !p.hold && !p.focus && !p.hidden && lw > 0 && now >= resumeAtRef.current) {
        const speedPxPerSec = lw / CAROUSEL_LOOP_DURATION_S;
        offsetRef.current = wrapOffset(offsetRef.current + speedPxPerSec * dt, lw);
        applyTransform();
      }

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', updateMetrics);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      viewport.removeEventListener('wheel', onWheel);
    };
  }, [applyTransform, categories, reduced]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragCleanupRef.current?.();

    const active = {
      id: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: offsetRef.current,
      dragged: false,
      abortedToVertical: false,
    };

    pauseStateRef.current.hold = true;
    resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
    suppressClickRef.current = false;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== active.id || active.abortedToVertical) return;
      const dx = ev.clientX - active.startX;
      const dy = ev.clientY - active.startY;

      if (active.pointerType !== 'mouse' && !active.dragged) {
        if (Math.abs(dy) > Math.abs(dx) + 4 && Math.abs(dy) > 6) {
          active.abortedToVertical = true;
          return;
        }
      }

      if (!active.dragged && Math.abs(dx) > CAROUSEL_DRAG_THRESHOLD_PX) {
        active.dragged = true;
        setIsDragging(true);
      }

      if (active.dragged && loopWidthRef.current > 0) {
        offsetRef.current = wrapOffset(active.startOffset - dx, loopWidthRef.current);
        applyTransform();
        resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== active.id) return;
      cleanup();
      pauseStateRef.current.hold = false;
      setIsDragging(false);
      resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
      if (active.dragged) {
        suppressClickRef.current = true;
        scheduleSuppressClear();
      }
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd, { passive: true });
    window.addEventListener('pointercancel', onEnd, { passive: true });
  };

  return (
    <div
      ref={viewportRef}
      className={`kitchen-marquee-viewport relative z-10 mt-10${isDragging ? ' is-dragging' : ''}`}
      role="region"
      aria-label="Fresh From Our Kitchen Categories"
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') pauseStateRef.current.hover = true;
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          pauseStateRef.current.hover = false;
          resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
        }
      }}
      onFocusCapture={(e) => {
        try {
          if (e.target instanceof Element && !e.target.matches(':focus-visible')) return;
        } catch {
          // Fallback to pausing cleanly if selector check isn't supported
        }
        pauseStateRef.current.focus = true;
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          pauseStateRef.current.focus = false;
          resumeAtRef.current = performance.now() + CAROUSEL_RESUME_DELAY_MS;
        }
      }}
      onClickCapture={(e) => {
        if (suppressClickRef.current) {
          e.preventDefault();
          e.stopPropagation();
          suppressClickRef.current = false;
        }
      }}
    >
      <div ref={trackRef} className="kitchen-marquee-track">
        <div ref={primaryGroupRef} className="kitchen-marquee-group">
          {categories.map((cat) => (
            <KitchenCategoryCard key={`primary-${cat.id}`} cat={cat} />
          ))}
        </div>
        <div className="kitchen-marquee-group" aria-hidden="true">
          {categories.map((cat) => (
            <KitchenCategoryCard key={`clone-${cat.id}`} cat={cat} isClone />
          ))}
        </div>
      </div>
    </div>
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
      <HeroScroll />

      {/* 3. PHOTO STRIP: Stacked Deck on Mobile / Uniform 4-Up Grid on Tablet & Desktop */}
      <section className="overflow-x-clip bg-cream py-16 sm:py-22" id="photo-showcase">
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
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-stretch">
              {PHOTO_STRIP_ITEMS.map((photo) => (
                <PhotoCard key={photo.id} photo={photo} className="flex flex-col" />
              ))}

              <GalleryFeatureCard reduced={reduced} />
            </div>
          )}
        </div>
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
      <section className="bg-cream py-18 sm:py-24" id="popular-dishes">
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

          {popularLoaded && dishes.length === 0 ? (
            <div className="mt-8 rounded-[var(--radius-card)] border border-latte bg-white p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[16px] font-medium text-roast">Explore our full 280+ dishes on the live menu</p>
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
            <div className="flex items-center gap-3.5">
              <span className="eyebrow text-brand-orange-ink">
                Amol Veg Resto
              </span>
              <span className="h-[1px] w-10 bg-brand-orange" aria-hidden="true" />
            </div>

            <h2 className="display mt-5 text-[clamp(36px,4.8vw,58px)] leading-[1.06] text-roast">
              Pure Veg Dining
              <br />
              in <span className="text-brand-orange-ink">Solapur</span>
            </h2>

            <p className="mt-5 max-w-[400px] text-[16px] leading-relaxed font-normal text-muted">
              A variety of delicious vegetarian dishes, freshly prepared and served with care.
            </p>

            <a
              href="/menu/"
              className="on-ink round mt-7 inline-flex h-12 items-center gap-2.5 rounded-full border border-maroon bg-maroon px-7 text-[14.5px] font-medium text-on-ink shadow-[var(--shadow-card)] transition-[transform,background-color,box-shadow] duration-[120ms] ease-[var(--ease-out)] hov:-translate-y-0.5 hov:bg-maroon-hover hov:shadow-[var(--shadow-hover)] prs:scale-[0.97] prs:duration-[80ms]"
            >
              <span>View Menu</span>
              <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>

          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-latte bg-sand shadow-[var(--shadow-hover)]">
            <SmartImage
              src="/images/hero-dish-card.jpg"
              alt="Steaming rich Paneer Butter Masala curry served in a hammered copper handi at Amol Veg Resto"
              loading="lazy"
              optimizeWidth={720}
              containerClassName="aspect-[4/3.35] w-full"
              className="size-full object-cover object-center transition-transform duration-[200ms] ease-[var(--ease-out)] hov:scale-[1.03]"
            />
          </div>
        </div>
      </section>

      {/* 8. REVIEWS: Stacked Interactive Deck + Direct AI Review Builder Link */}
      <section className="border-t border-latte bg-sand py-18 sm:py-24" id="testimonials">
        <div className="container-page grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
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

            <p className="mt-4 max-w-[460px] text-[16px] leading-relaxed font-normal text-muted">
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
                variant="cream"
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
