import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Star,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReviewItem } from '../../siteConfig';
import type { SignatureDish, ShowcasePhoto } from '../../data/amolData';
import { cx, useReducedMotion } from '../../lib/hooks';
import { PureVegBadge } from './Display';
import { Button } from './Button';
import { SmartImage } from './SmartImage';

export function DishCard({
  dish,
  onSelect,
}: {
  dish: SignatureDish;
  onSelect: (dish: SignatureDish) => void;
}) {
  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border-2 border-roast bg-white shadow-[var(--shadow-hard)] transition-shadow hov:shadow-[var(--shadow-hard-lg)]"
    >
      <button
        type="button"
        onClick={() => onSelect(dish)}
        className="flex flex-1 flex-col text-left focus-visible:outline-none"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b-2 border-roast bg-sand">
          <SmartImage
            src={dish.imageSrc || '/images/hero-dish-card.jpg'}
            alt={dish.title}
            loading="lazy"
            optimizeWidth={560}
            containerClassName="size-full"
            className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06]"
          />
          <div className="absolute top-3 left-3">
            <PureVegBadge label="Pure Veg" />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[21px] leading-snug font-bold text-roast">{dish.title}</h3>
            {dish.price && (
              <span className="condensed shrink-0 text-[20px] text-orange-text">
                {dish.price}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center justify-end border-t border-latte pt-3">
            <span className="condensed inline-flex shrink-0 items-center gap-1 text-[12px] text-roast transition-transform group-hover:translate-x-1">
              Details <ArrowRight className="size-3.5" aria-hidden />
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
}

export function PhotoCard({
  photo,
  className,
  stacked = false,
}: {
  photo: ShowcasePhoto;
  className?: string;
  stacked?: boolean;
}) {
  return (
    <motion.figure
      style={stacked ? undefined : { rotate: `${photo.tilt}deg` }}
      whileHover={stacked ? undefined : { rotate: 0, scale: 1.03, y: -4 }}
      transition={{ duration: 0.28, ease: [0.34, 1.56, 0.64, 1] }}
      className={cx(
        'overflow-hidden rounded-[var(--radius-lg)] border-2 border-roast bg-white p-2.5 shadow-[var(--shadow-hard)]',
        className
      )}
    >
      <div className="aspect-[4/4.3] overflow-hidden rounded-[var(--radius-sm)] border border-roast/20 bg-sand">
        <SmartImage
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          optimizeWidth={560}
          containerClassName="size-full"
          className="size-full object-cover"
        />
      </div>
      <figcaption className="condensed pt-2.5 pb-1 text-center text-[15px] text-roast">
        {photo.caption}
      </figcaption>
    </motion.figure>
  );
}

export interface StackedCardCarouselProps<T> {
  items: readonly T[];
  getKey: (item: T, index: number) => string;
  renderCard: (item: T, index: number) => ReactNode;
  ariaLabel: string;
  id?: string;
  className?: string;
  backCardBg?: string;
}

/**
 * Interactive tactile stacked-deck carousel ("one on one") for mobile viewports.
 * Supports horizontal swipe gestures, Prev/Next buttons, and dot indicators.
 */
export function StackedCardCarousel<T>({
  items,
  getKey,
  renderCard,
  ariaLabel,
  id,
  className,
  backCardBg = 'bg-sand',
}: StackedCardCarouselProps<T>) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const reduced = useReducedMotion();

  if (!items.length) return null;

  const activeIndex = ((index % items.length) + items.length) % items.length;
  const step = (delta: 1 | -1) => {
    if (items.length < 2) return;
    setDirection(delta);
    setIndex((prev) => (prev + delta + items.length) % items.length);
  };
  const jumpTo = (targetIdx: number) => {
    if (targetIdx === activeIndex) return;
    setDirection(targetIdx > activeIndex ? 1 : -1);
    setIndex(targetIdx);
  };

  return (
    <div
      id={id}
      data-stacked-carousel={ariaLabel}
      data-active-index={activeIndex}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={cx('mx-auto w-full max-w-[340px]', className)}
    >
      <div className="relative pr-3 pb-4">
        {items.length > 2 && (
          <div
            aria-hidden="true"
            className={cx(
              'pointer-events-none absolute inset-0 right-3 bottom-4 translate-x-3 translate-y-4 rotate-[3.2deg] scale-[0.94] rounded-[var(--radius-lg)] border-2 border-roast opacity-85 shadow-[var(--shadow-hard-sm)]',
              backCardBg
            )}
          />
        )}
        {items.length > 1 && (
          <div
            aria-hidden="true"
            className={cx(
              'pointer-events-none absolute inset-0 right-3 bottom-4 translate-x-1.5 translate-y-2 -rotate-[2.4deg] scale-[0.97] rounded-[var(--radius-lg)] border-2 border-roast shadow-[var(--shadow-hard)]',
              backCardBg
            )}
          />
        )}

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={getKey(items[activeIndex], activeIndex)}
            custom={direction}
            variants={
              reduced
                ? undefined
                : {
                    enter: (dir: number) => ({
                      opacity: 0,
                      x: dir > 0 ? 48 : -48,
                      rotate: dir > 0 ? 3 : -3,
                      scale: 0.96,
                    }),
                    center: { opacity: 1, x: 0, rotate: 0, scale: 1 },
                    exit: (dir: number) => ({
                      opacity: 0,
                      x: dir > 0 ? -76 : 76,
                      rotate: dir > 0 ? -5 : 5,
                      scale: 0.94,
                    }),
                  }
            }
            initial={reduced ? false : 'enter'}
            animate="center"
            exit={reduced ? undefined : 'exit'}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            drag={reduced || items.length < 2 ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.38}
            onDragEnd={(_, info) => {
              if (info.offset.x < -40 || info.velocity.x < -280) step(1);
              else if (info.offset.x > 40 || info.velocity.x > 280) step(-1);
            }}
            className="relative z-20 touch-pan-y select-none"
          >
            {renderCard(items[activeIndex], activeIndex)}
          </motion.div>
        </AnimatePresence>
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={`Previous in ${ariaLabel}`}
            className="round inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-roast bg-cream text-roast shadow-[var(--shadow-hard-sm)] transition-transform active:translate-y-0.5"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>

          <div className="flex items-center gap-1.5 rounded-full border-2 border-roast bg-cream px-3 py-1.5 shadow-[var(--shadow-hard-sm)]">
            {items.map((item, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={getKey(item, i)}
                  type="button"
                  onClick={() => jumpTo(i)}
                  aria-label={`Show card ${i + 1} of ${items.length}`}
                  aria-current={active ? 'true' : undefined}
                  className={cx(
                    'round h-2 rounded-full transition-all duration-200',
                    active ? 'w-5 border border-roast bg-orange' : 'w-2 bg-roast/25'
                  )}
                />
              );
            })}
            <span className="condensed ml-1.5 text-[13px] text-roast" aria-live="polite">
              {activeIndex + 1} / {items.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => step(1)}
            aria-label={`Next in ${ariaLabel}`}
            className="round inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-roast bg-orange text-roast shadow-[var(--shadow-hard-sm)] transition-transform active:translate-y-0.5"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

export function ReviewStack({ reviews }: { reviews: ReviewItem[] }) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const safeReviews = reviews.length ? reviews : [];
  if (!safeReviews.length) return null;

  const activeIndex = index % safeReviews.length;
  const active = safeReviews[activeIndex];
  const nextCard = safeReviews[(index + 1) % safeReviews.length];
  const next = () => setIndex((i) => (i + 1) % safeReviews.length);

  return (
    <div id="reviews-stack-card" className="relative mx-auto w-full max-w-[460px] pr-2 pb-2 sm:pr-0 sm:pb-0">
      {/* Back deck card for tactile stacked depth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-1.5 translate-y-2 rotate-[2deg] rounded-[var(--radius-xl)] border-2 border-roast bg-sand p-7 opacity-90 shadow-[var(--shadow-hard)] sm:translate-x-3 sm:translate-y-3 sm:rotate-[3deg]"
      >
        <p className="condensed text-[15px] text-muted">{nextCard?.attribution}</p>
      </div>

      {/* Front active interactive card */}
      <div
        data-review-card
        className="relative rounded-[var(--radius-xl)] border-2 border-roast bg-cream p-5 shadow-[var(--shadow-hard-lg)] sm:p-8"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" aria-label="Rated 5 stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className="size-4 fill-[#F5B31B] text-[#2A1710]"
                strokeWidth={2}
                aria-hidden
              />
            ))}
          </div>
          <span className="condensed rounded-[var(--radius-xs)] border border-roast bg-sand px-2.5 py-0.5 text-[12px] text-roast">
            {activeIndex + 1} / {safeReviews.length}
          </span>
        </div>

        {/* Fixed-height CSS Grid sizer prevents card height from jumping between reviews */}
        <div className="mt-5 grid items-start">
          {safeReviews.map((rev) => (
            <p
              key={`quote-sizer-${rev.id}`}
              aria-hidden="true"
              className="invisible pointer-events-none col-start-1 row-start-1 text-[17px] leading-relaxed font-semibold text-roast select-none sm:text-[19px]"
            >
              “{rev.quote}”
            </p>
          ))}

          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={active.id || activeIndex}
              initial={reduced ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="col-start-1 row-start-1 text-[17px] leading-relaxed font-semibold text-roast sm:text-[19px]"
            >
              “{active.quote}”
            </motion.blockquote>
          </AnimatePresence>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t-2 border-latte pt-4">
          <div className="grid min-w-0 items-center">
            {safeReviews.map((rev) => (
              <span
                key={`attr-sizer-${rev.id}`}
                aria-hidden="true"
                className="condensed invisible pointer-events-none col-start-1 row-start-1 text-[14px] text-orange-text not-italic select-none sm:text-[16px]"
              >
                — {rev.attribution}
              </span>
            ))}
            <cite className="condensed col-start-1 row-start-1 text-[14px] text-orange-text not-italic sm:text-[16px]">
              — {active.attribution}
            </cite>
          </div>

          <Button size="sm" variant="dark" onClick={next} className="shrink-0">
            Next review
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Disclosure({
  q,
  a,
  defaultOpen = false,
}: {
  q: string;
  a: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();

  return (
    <div className="border-b-2 border-latte">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hov:text-orange-text"
      >
        <span className="condensed text-[20px] leading-snug text-roast sm:text-[22px]">{q}</span>
        <span
          className={cx(
            'round inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-roast transition-colors',
            open ? 'on-ink bg-roast text-cream' : 'bg-cream text-roast'
          )}
        >
          <ChevronDown
            className={cx('size-4 transition-transform duration-200', open && 'rotate-180')}
            aria-hidden
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-5 text-[16px] leading-relaxed font-medium text-muted">{a}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StatPlaque({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-lg)] border-2 border-roast bg-cream p-5 text-center shadow-[var(--shadow-hard)]">
      <span className="display text-[clamp(36px,5vw,52px)] text-orange-text">{value}</span>
      <span className="mt-1.5 text-[14px] font-bold text-roast">{label}</span>
    </div>
  );
}

export function HighlightPill({
  icon,
  text,
}: {
  icon?: ReactNode;
  text: string;
}) {
  return (
    <span className="condensed inline-flex items-center gap-1.5 rounded-full border-2 border-roast bg-sand px-3.5 py-1.5 text-[13px] text-roast">
      {icon ?? <Sparkles className="size-3.5 text-orange-text" aria-hidden />}
      {text}
    </span>
  );
}

export function PrepTime({ mins }: { mins?: string }) {
  if (!mins) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-bold text-muted">
      <Clock className="size-3.5 text-orange-text" aria-hidden />
      {mins}
    </span>
  );
}
