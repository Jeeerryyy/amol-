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
  const reduced = useReducedMotion();

  return (
    <motion.article
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-latte bg-white shadow-[var(--shadow-card)] transition-[box-shadow,border-color,transform] duration-[120ms] ease-[var(--ease-out)] hov:border-stone hov:shadow-[var(--shadow-hover)] prs:scale-[0.985] prs:duration-[80ms]"
    >
      <button
        type="button"
        onClick={() => onSelect(dish)}
        className="flex flex-1 flex-col text-left focus-visible:outline-none"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-latte bg-sand">
          <SmartImage
            src={dish.imageSrc || '/images/hero-dish-card.jpg'}
            alt={dish.title}
            loading="lazy"
            optimizeWidth={560}
            containerClassName="size-full"
            className="size-full object-cover transition-transform duration-[200ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
          />
          <div className="absolute top-3 left-3">
            <PureVegBadge label="Pure Veg" />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-5">
          <div className="flex items-start justify-between gap-2.5">
            <h3 className="text-[20px] leading-snug font-semibold text-roast">{dish.title}</h3>
            {dish.price && (
              <span className="shrink-0 text-[15px] font-semibold text-maroon">
                {dish.price}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center justify-end border-t border-latte pt-3">
            <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-brand-orange-ink transition-transform duration-[120ms] ease-[var(--ease-out)] group-hover:translate-x-1">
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
}: {
  photo: ShowcasePhoto;
  className?: string;
  stacked?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.figure
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
      className={cx(
        'overflow-hidden rounded-[var(--radius-card)] border border-latte bg-white shadow-[var(--shadow-card)] transition-[box-shadow,border-color,transform] duration-[120ms] ease-[var(--ease-out)] hov:border-stone hov:shadow-[var(--shadow-hover)]',
        className
      )}
    >
      <div className="aspect-[4/4.2] w-full overflow-hidden border-b border-latte bg-sand">
        <SmartImage
          src={photo.src}
          alt={photo.alt}
          loading="lazy"
          optimizeWidth={560}
          containerClassName="size-full"
          className="size-full object-cover transition-transform duration-[200ms] ease-[var(--ease-out)] hov:scale-[1.03]"
        />
      </div>
      <figcaption className="px-4 py-3.5 text-center text-[14px] font-medium text-roast">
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
      <div className="relative pb-3">
        {items.length > 2 && (
          <div
            aria-hidden="true"
            className={cx(
              'pointer-events-none absolute inset-x-3 top-2 bottom-2 translate-y-2 rounded-[var(--radius-card)] border border-latte opacity-65 shadow-[var(--shadow-xs)]',
              backCardBg
            )}
          />
        )}
        {items.length > 1 && (
          <div
            aria-hidden="true"
            className={cx(
              'pointer-events-none absolute inset-x-1.5 top-1 bottom-2.5 translate-y-1 rounded-[var(--radius-card)] border border-latte opacity-90 shadow-[var(--shadow-card)]',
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
                      x: dir > 0 ? 32 : -32,
                      scale: 0.98,
                    }),
                    center: { opacity: 1, x: 0, scale: 1 },
                    exit: (dir: number) => ({
                      opacity: 0,
                      x: dir > 0 ? -40 : 40,
                      scale: 0.98,
                    }),
                  }
            }
            initial={reduced ? false : 'enter'}
            animate="center"
            exit={reduced ? undefined : 'exit'}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            drag={reduced || items.length < 2 ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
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
        <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={`Previous in ${ariaLabel}`}
            className="round inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-latte bg-white text-roast shadow-[var(--shadow-xs)] transition-colors hover:bg-sand"
          >
            <ChevronLeft className="size-4.5" aria-hidden />
          </button>

          <div className="flex items-center gap-1.5 rounded-full border border-latte bg-white px-3 py-1.5 shadow-[var(--shadow-xs)]">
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
                    'round h-1.5 rounded-full transition-[width,background-color] duration-[160ms] ease-[var(--ease-out)]',
                    active ? 'w-5 bg-maroon' : 'w-1.5 bg-stone'
                  )}
                />
              );
            })}
            <span className="ml-1.5 text-[12px] font-medium text-muted" aria-live="polite">
              {activeIndex + 1} / {items.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => step(1)}
            aria-label={`Next in ${ariaLabel}`}
            className="round on-ink inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-maroon bg-maroon text-on-ink shadow-[var(--shadow-xs)] transition-colors hover:bg-maroon-hover"
          >
            <ChevronRight className="size-4.5" aria-hidden />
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
    <div id="reviews-stack-card" className="relative mx-auto w-full max-w-[480px] pb-3">
      {/* Subtle grounded back deck card for depth */}
      <div
        aria-hidden="true"
        className="absolute inset-x-3 top-2 bottom-0 rounded-[var(--radius-lg)] border border-latte bg-cream/70 p-6 opacity-80 shadow-[var(--shadow-card)]"
      >
        <p className="eyebrow text-muted/60">{nextCard?.attribution}</p>
      </div>

      {/* Front active interactive card */}
      <div
        data-review-card
        className="relative rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-hover)] sm:p-8"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" aria-label="Rated 5 stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className="size-4 fill-brand-orange text-brand-orange"
                strokeWidth={1.75}
                aria-hidden
              />
            ))}
          </div>
          <span className="round rounded-full border border-latte bg-cream px-3 py-0.5 text-[12px] font-medium text-muted">
            {activeIndex + 1} / {safeReviews.length}
          </span>
        </div>

        {/* Fixed-height CSS Grid sizer prevents card height from jumping between reviews */}
        <div className="mt-5 grid items-start">
          {safeReviews.map((rev) => (
            <p
              key={`quote-sizer-${rev.id}`}
              aria-hidden="true"
              className="invisible pointer-events-none col-start-1 row-start-1 font-serif text-[19px] leading-relaxed font-medium text-roast select-none sm:text-[22px]"
            >
              “{rev.quote}”
            </p>
          ))}

          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={active.id || activeIndex}
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="col-start-1 row-start-1 font-serif text-[19px] leading-relaxed font-medium text-roast sm:text-[22px]"
            >
              “{active.quote}”
            </motion.blockquote>
          </AnimatePresence>
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-latte pt-4">
          <div className="grid min-w-0 items-center">
            {safeReviews.map((rev) => (
              <span
                key={`attr-sizer-${rev.id}`}
                aria-hidden="true"
                className="eyebrow invisible pointer-events-none col-start-1 row-start-1 text-brand-orange-ink not-italic select-none"
              >
                — {rev.attribution}
              </span>
            ))}
            <cite className="eyebrow col-start-1 row-start-1 text-brand-orange-ink not-italic">
              — {active.attribution}
            </cite>
          </div>

          <Button size="sm" variant="primary" onClick={next} className="shrink-0">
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
    <div className="border-b border-latte last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hov:text-maroon"
      >
        <span className="font-serif text-[21px] leading-snug font-semibold text-roast sm:text-[23px]">{q}</span>
        <span
          className={cx(
            'round inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors',
            open ? 'on-ink border-maroon bg-maroon text-on-ink' : 'border-latte bg-cream text-roast'
          )}
        >
          <ChevronDown
            className={cx('size-4 transition-transform duration-[160ms] ease-[var(--ease-out)]', open && 'rotate-180')}
            aria-hidden
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-5 text-[15.5px] leading-relaxed font-normal text-muted">{a}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StatPlaque({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-latte bg-white p-6 text-center shadow-[var(--shadow-card)]">
      <span className="display text-[clamp(34px,4.5vw,48px)] text-maroon">{value}</span>
      <span className="mt-1.5 text-[13.5px] font-medium text-muted">{label}</span>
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
    <span className="round inline-flex items-center gap-1.5 rounded-full border border-latte bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-roast shadow-[var(--shadow-xs)]">
      {icon ?? <Sparkles className="size-3.5 text-brand-orange-ink" aria-hidden />}
      {text}
    </span>
  );
}

export function PrepTime({ mins }: { mins?: string }) {
  if (!mins) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-muted">
      <Clock className="size-3.5 text-brand-orange-ink" aria-hidden />
      {mins}
    </span>
  );
}
