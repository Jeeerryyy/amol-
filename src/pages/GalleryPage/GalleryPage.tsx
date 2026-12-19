import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Utensils, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { siteConfig, type GalleryPageItem } from '../../siteConfig';
import { apiUrl } from '../../utils/api';
import { useFocusTrap, useReducedMotion } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonAnchor, IconButton } from '../../components/ui/Button';
import { PageHero, PureVegBadge } from '../../components/ui/Display';
import { Chip } from '../../components/ui/Form';
import { SkeletonCardGrid } from '../../components/ui/Skeleton';
import { SmartImage } from '../../components/ui/SmartImage';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { fetchWithTimeout } from '../../utils/network';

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
                  <span className="round absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-cream/90 px-3 py-1 text-[12px] font-medium text-roast backdrop-blur-sm shadow-[var(--shadow-xs)]">
                    <Maximize2 className="size-3" aria-hidden />
                    Zoom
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

      {/* Lightbox Modal */}
      <GalleryLightbox
        item={currentLightboxItem}
        index={activeLightboxIndex ?? 0}
        total={filteredItems.length}
        reduced={reduced}
        onClose={handleCloseLightbox}
        onPrev={handlePrevLightbox}
        onNext={handleNextLightbox}
      />
    </div>
  );
}

function GalleryLightbox({
  item,
  index,
  total,
  reduced,
  onClose,
  onPrev,
  onNext,
}: {
  item: GalleryPageItem | null;
  index: number;
  total: number;
  reduced: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, item !== null, onClose);

  useEffect(() => {
    if (!item || total <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, total, onPrev, onNext]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0.01 : 0.14, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim/80 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={item.title}
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] },
            }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.01 } }
                : { opacity: 0, scale: 0.97, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }
            }
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[820px] overflow-hidden rounded-[var(--radius-lg)] border border-latte bg-cream shadow-[var(--shadow-float)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-latte bg-white px-5 py-3.5">
              <h3 className="font-serif text-[22px] font-semibold text-roast">{item.title}</h3>
              <IconButton
                tone="cream"
                size="sm"
                data-autofocus
                aria-label="Close photo preview"
                onClick={onClose}
              >
                <X aria-hidden />
              </IconButton>
            </div>

            <div className="relative bg-maroon">
              <SmartImage
                src={item.imageSrc}
                fallbackSrc="/images/hero-dish-card.jpg"
                alt={item.title}
                optimizeWidth={null}
                loading="eager"
                containerClassName="min-h-[260px] bg-maroon"
                className="max-h-[65vh] w-full object-contain"
              />
              {total > 1 && (
                <>
                  <div className="absolute top-1/2 left-3 -translate-y-1/2">
                    <IconButton
                      tone="cream"
                      size="sm"
                      aria-label="Previous photo"
                      onClick={onPrev}
                    >
                      <ChevronLeft aria-hidden />
                    </IconButton>
                  </div>
                  <div className="absolute top-1/2 right-3 -translate-y-1/2">
                    <IconButton
                      tone="cream"
                      size="sm"
                      aria-label="Next photo"
                      onClick={onNext}
                    >
                      <ChevronRight aria-hidden />
                    </IconButton>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-latte bg-white px-5 py-3.5 text-[14px] font-normal text-roast">
              <span>{item.caption}</span>
              <span className="eyebrow text-brand-orange-ink">
                {index + 1} / {total}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default GalleryPage;
