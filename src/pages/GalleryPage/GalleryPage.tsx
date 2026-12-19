import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, Utensils, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { siteConfig, type GalleryPageItem } from '../../siteConfig';
import { apiUrl } from '../../utils/api';
import { useFocusTrap, useReducedMotion } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonAnchor } from '../../components/ui/Button';
import { PageHero, PureVegBadge } from '../../components/ui/Display';
import { Chip } from '../../components/ui/Form';
import { SkeletonCardGrid } from '../../components/ui/Skeleton';
import { SmartImage } from '../../components/ui/SmartImage';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { fetchWithTimeout, optimizeImageUrl } from '../../utils/network';

const GALLERY_CACHE_KEY = 'gallery_items';

export function GalleryPage() {
  usePublicSite('gallery', 'Photo Gallery');
  const reduced = useReducedMotion();
  const { galleryPage } = siteConfig;
  const [itemsList, setItemsList] = useState<GalleryPageItem[]>(
    () => readPublicCache<GalleryPageItem[]>(GALLERY_CACHE_KEY) || galleryPage.items
  );
  const [galleryLoaded, setGalleryLoaded] = useState<boolean>(() => Boolean(readPublicCache(GALLERY_CACHE_KEY)));
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();

    fetchWithTimeout(apiUrl('/api/public/gallery'), { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: any[]) => {
        if (Array.isArray(data)) {
          const mapped: GalleryPageItem[] = data.map((item) => ({
            id: String(item.id),
            title: item.alt_text || item.caption || 'Amol Veg Gallery',
            category: item.category || 'food',
            caption: item.caption || item.alt_text || '',
            imageSrc: item.url,
            aspect: item.aspect === 'wide' ? 'wide' : 'standard',
          }));
          setItemsList(mapped);
          writePublicCache(GALLERY_CACHE_KEY, mapped);
          setGalleryLoaded(true);
        }
      })
      .catch(() => {
        setGalleryLoaded(true);
      });

    return () => controller.abort();
  }, []);

  const filteredItems =
    activeCategory === 'all'
      ? itemsList
      : itemsList.filter((item) => item.category === activeCategory);

  const handleCloseLightbox = useCallback(() => setActiveLightboxIndex(null), []);
  const handlePrevLightbox = useCallback(() => {
    setActiveLightboxIndex((prev) =>
      prev !== null ? (prev > 0 ? prev - 1 : filteredItems.length - 1) : 0
    );
  }, [filteredItems.length]);
  const handleNextLightbox = useCallback(() => {
    setActiveLightboxIndex((prev) =>
      prev !== null ? (prev < filteredItems.length - 1 ? prev + 1 : 0) : 0
    );
  }, [filteredItems.length]);

  const currentLightboxItem =
    activeLightboxIndex !== null ? filteredItems[activeLightboxIndex] : null;

  return (
    <div id="gallery-page" className="bg-cream text-roast">
      <PageHero
        title="Moments At Amol Veg"
        body={galleryPage.subtitle}
      />

      <section className="container-page py-14">
        {/* Category Chips */}
        <div
          role="toolbar"
          aria-label="Filter photo gallery"
          className="flex flex-wrap items-center justify-center gap-2.5"
        >
          {galleryPage.categories.map((cat) => (
            <Chip
              key={cat.id}
              selected={activeCategory === cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                setActiveLightboxIndex(null);
              }}
              count={
                cat.id === 'all'
                  ? itemsList.length
                  : itemsList.filter((i) => i.category === cat.id).length
              }
            >
              {cat.label}
            </Chip>
          ))}
        </div>

        {/* Grid */}
        {!galleryLoaded && filteredItems.length === 0 ? (
          <div className="mt-10">
            <SkeletonCardGrid count={6} />
          </div>
        ) : galleryLoaded && filteredItems.length === 0 ? (
          <div className="mt-10 rounded-[var(--radius-card)] border border-latte bg-white p-10 text-center shadow-[var(--shadow-card)]">
            <p className="font-serif text-[22px] font-semibold text-roast">No gallery photos available right now</p>
            <p className="mt-1 text-[14px] text-muted">Check back soon or browse our freshly updated digital menu.</p>
          </div>
        ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => (
            <motion.article
              key={item.id}
              whileHover={reduced ? undefined : { y: -2 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-latte bg-white shadow-[var(--shadow-card)] transition-[box-shadow,border-color] duration-[120ms] ease-[var(--ease-out)] hov:border-stone hov:shadow-[var(--shadow-hover)]"
            >
              <button
                type="button"
                onClick={() => setActiveLightboxIndex(idx)}
                className="flex h-full w-full flex-col text-left focus-visible:outline-none"
                aria-label={`Open full preview of ${item.title}`}
              >
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b border-latte bg-sand">
                  <SmartImage
                    src={item.imageSrc}
                    fallbackSrc="/images/hero-dish-card.jpg"
                    alt={item.title}
                    optimizeWidth={720}
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    containerClassName="size-full"
                    className="size-full object-cover transition-transform duration-[200ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
                  />
                  <span className="round absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-ink/70 px-3 py-1.5 text-[11.5px] font-medium text-cream backdrop-blur-sm transition-all duration-200 group-hover:bg-ink/90 sm:opacity-90 sm:group-hover:opacity-100">
                    <Maximize2 className="size-3.5" aria-hidden />
                    View
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-1.5 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-sans text-[16px] font-semibold text-roast">{item.title}</h2>
                    <PureVegBadge label={item.category} />
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-muted">{item.caption}</p>
                </div>
              </button>
            </motion.article>
          ))}
        </div>
        )}

        <div className="mt-14 flex flex-col items-center gap-4 text-center">
          <p className="eyebrow text-brand-orange-ink">Craving What You See?</p>
          <ButtonAnchor href="/menu/" variant="primary" size="lg" icon={<Utensils aria-hidden />}>
            Explore All 280+ Pure Veg Dishes
          </ButtonAnchor>
        </div>
      </section>

      {/* Full-Screen Gallery Lightbox */}
      <GalleryLightbox
        items={filteredItems}
        item={currentLightboxItem}
        index={activeLightboxIndex ?? 0}
        total={filteredItems.length}
        reduced={reduced}
        onSelectIndex={(idx) => setActiveLightboxIndex(idx)}
        onClose={handleCloseLightbox}
        onPrev={handlePrevLightbox}
        onNext={handleNextLightbox}
      />
    </div>
  );
}

function GalleryLightbox({
  items,
  item,
  index,
  total,
  reduced,
  onSelectIndex,
  onClose,
  onPrev,
  onNext,
}: {
  items: GalleryPageItem[];
  item: GalleryPageItem | null;
  index: number;
  total: number;
  reduced: boolean;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<number>(0);
  const [zoomed, setZoomed] = useState(false);

  useFocusTrap(dialogRef, item !== null, onClose);

  // Reset zoom whenever slide changes or modal closes
  useEffect(() => {
    setZoomed(false);
  }, [index, item]);

  // Preload adjacent gallery photos for instant swipe/arrow navigation
  useEffect(() => {
    if (!item || total <= 1) return;
    const prevIdx = (index - 1 + total) % total;
    const nextIdx = (index + 1) % total;
    for (const idx of [prevIdx, nextIdx]) {
      const target = items[idx]?.imageSrc;
      if (target) {
        const preloader = new Image();
        preloader.src = optimizeImageUrl(target, 1600);
      }
    }
  }, [item, index, total, items]);

  // Keep active thumbnail visible in horizontal strip
  useEffect(() => {
    if (!item) return;
    const activeThumb = thumbRefs.current[index];
    activeThumb?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [index, item, reduced]);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && total > 1) onPrev();
      if (e.key === 'ArrowRight' && total > 1) onNext();
      if (e.key === '+' || e.key === '=') setZoomed(true);
      if (e.key === '-') setZoomed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, total, onPrev, onNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoomed || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoomed || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    // Horizontal swipe -> navigate photos
    if (total > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) onNext();
      else onPrev();
      return;
    }
    // Vertical swipe down -> dismiss viewer
    if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) {
      onClose();
      return;
    }
    // Double-tap -> toggle zoom
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        setZoomed((z) => !z);
        lastTapRef.current = 0;
      } else {
        lastTapRef.current = now;
      }
    }
  };

  const showCaptionDiffers =
    Boolean(item?.caption?.trim()) &&
    item!.caption.trim().toLowerCase() !== item!.title.trim().toLowerCase();

  const lightboxNode = (
    <AnimatePresence>
      {item && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${item.title} — photo ${index + 1} of ${total}`}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[120] flex h-[100dvh] w-screen flex-col bg-black/95 text-white backdrop-blur-md select-none"
        >
          {/* Top Floating Bar */}
          <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 bg-gradient-to-b from-black/80 via-black/45 to-transparent px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:pt-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[12px] font-semibold tracking-wide text-white tabular-nums backdrop-blur-sm">
                {index + 1} / {total}
              </span>
              {item.category && (
                <span className="hidden truncate rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium tracking-wider text-white/80 uppercase sm:inline-flex">
                  {item.category}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Reset zoom' : 'Zoom in photo'}
                className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {zoomed ? <ZoomOut className="size-4.5" aria-hidden /> : <ZoomIn className="size-4.5" aria-hidden />}
              </button>
              <button
                type="button"
                data-autofocus
                onClick={onClose}
                aria-label="Close full-screen preview"
                className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
          </header>

          {/* Main Image Stage */}
          <div
            className={`relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-18 ${
              zoomed ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden'
            }`}
            onClick={(e) => {
              if (e.target === e.currentTarget && !zoomed) onClose();
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Desktop side arrows — positioned in side gutters outside image area */}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-4 z-20 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-all hover:scale-105 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next photo"
                  className="absolute top-1/2 right-4 z-20 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-all hover:scale-105 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={item.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: { duration: reduced ? 0.01 : 0.18, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0.01 } }
                    : { opacity: 0, scale: 0.985, transition: { duration: 0.12, ease: [0.22, 1, 0.36, 1] } }
                }
                className={`flex max-h-full max-w-full items-center justify-center ${
                  zoomed ? 'p-4' : ''
                }`}
                onDoubleClick={() => setZoomed((z) => !z)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (zoomed) setZoomed(false);
                }}
              >
                <SmartImage
                  src={item.imageSrc}
                  fallbackSrc="/images/hero-dish-card.jpg"
                  alt={item.title}
                  optimizeWidth={zoomed ? null : 1600}
                  loading="eager"
                  containerClassName="flex max-h-full max-w-full items-center justify-center bg-transparent"
                  className={`rounded-md transition-transform duration-200 ease-out ${
                    zoomed
                      ? 'max-h-[none] max-w-[none] w-[160vw] sm:w-[130vw] cursor-zoom-out object-contain'
                      : 'max-h-[calc(100dvh-215px)] sm:max-h-[calc(100dvh-225px)] max-w-full w-auto object-contain cursor-zoom-in shadow-2xl'
                  }`}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Info + Mobile Controls / Desktop Thumbnail Strip */}
          <footer className="relative z-20 flex shrink-0 flex-col gap-3 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5">
            <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
              <h3 className="font-serif text-[18px] leading-snug font-semibold text-white sm:text-[21px]">
                {item.title}
              </h3>
              {showCaptionDiffers && (
                <p className="mt-1 line-clamp-2 max-w-xl text-[13px] leading-relaxed text-white/75 sm:text-[14px]">
                  {item.caption}
                </p>
              )}
            </div>

            {/* Mobile bottom navigation bar — keeps photo completely unobstructed */}
            {total > 1 && (
              <div className="flex items-center justify-center gap-4 sm:hidden">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous photo"
                  className="inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full border border-white/20 bg-white/10 px-4 text-[13px] font-medium text-white backdrop-blur-sm active:bg-white/20"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Prev
                </button>
                <span className="text-[12px] font-medium text-white/70 tabular-nums">
                  Swipe or tap
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next photo"
                  className="inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full border border-white/20 bg-white/10 px-4 text-[13px] font-medium text-white backdrop-blur-sm active:bg-white/20"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              </div>
            )}

            {/* Desktop / Tablet thumbnail strip */}
            {total > 1 && (
              <div
                className="mx-auto hidden max-w-full items-center gap-2 overflow-x-auto px-1 py-0.5 sm:flex"
                aria-label="Gallery thumbnails"
              >
                {items.map((thumb, i) => {
                  const active = i === index;
                  return (
                    <button
                      key={`thumb-${thumb.id}`}
                      ref={(el) => {
                        thumbRefs.current[i] = el;
                      }}
                      type="button"
                      onClick={() => onSelectIndex(i)}
                      aria-label={`View photo ${i + 1}: ${thumb.title}`}
                      aria-current={active ? 'true' : undefined}
                      className={`relative h-11 w-14 shrink-0 overflow-hidden rounded-md border-2 transition-all duration-150 ${
                        active
                          ? 'scale-105 border-white opacity-100 ring-2 ring-brand-orange/80'
                          : 'border-white/15 opacity-55 hover:opacity-90'
                      }`}
                    >
                      <SmartImage
                        src={thumb.imageSrc}
                        fallbackSrc="/images/hero-dish-card.jpg"
                        alt=""
                        optimizeWidth={160}
                        loading="eager"
                        containerClassName="size-full bg-black"
                        className="size-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(lightboxNode, document.body) : null;
}

export default GalleryPage;
