import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cx, useReducedMotion } from '../../lib/hooks';
import { SmartImage } from './SmartImage';

export interface SliderImageItem {
  id: string;
  url: string;
  alt_text?: string | null;
  caption?: string | null;
}

interface ImageCrossfadeSliderProps {
  slides: SliderImageItem[];
  fallbackUrl: string;
  fallbackAlt?: string;
  intervalMs?: number;
  showCaption?: boolean;
  showControls?: boolean;
  ariaLabel?: string;
  optimizeWidth?: number | null;
  sizes?: string;
  loading?: 'eager' | 'lazy';
  className?: string;
  aspectClassName?: string;
  reduced?: boolean;
}

export const ImageCrossfadeSlider: React.FC<ImageCrossfadeSliderProps> = ({
  slides,
  fallbackUrl,
  fallbackAlt = 'Amol Veg Resto',
  intervalMs = 3000,
  showCaption = false,
  showControls = true,
  ariaLabel = 'Image showcase',
  optimizeWidth = null,
  sizes,
  loading = 'eager',
  className,
  aspectClassName = 'w-full',
  reduced: reducedProp,
}) => {
  const hookReduced = useReducedMotion();
  const reduced = reducedProp ?? hookReduced;

  const normalizedSlides = useMemo<SliderImageItem[]>(() => {
    const valid = (slides || []).filter((s) => s && typeof s.url === 'string' && s.url.trim().length > 0);
    if (valid.length > 0) return valid;
    return [
      {
        id: 'fallback-slide',
        url: fallbackUrl,
        alt_text: fallbackAlt,
        caption: null,
      },
    ];
  }, [slides, fallbackUrl, fallbackAlt]);

  const count = normalizedSlides.length;
  const isMulti = count > 1;

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    setActiveIndex((prev) => (count > 0 ? prev % count : 0));
  }, [count]);

  useEffect(() => {
    if (!isMulti || paused || reduced) return;
    const ms = Math.max(1000, Math.min(15000, Number(intervalMs) || 3000));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [isMulti, paused, reduced, intervalMs, count]);

  const goPrev = () => {
    if (!isMulti) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = () => {
    if (!isMulti) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const currentSlide = normalizedSlides[safeIndex];
  const captionText = showCaption && currentSlide?.caption ? currentSlide.caption.trim() : '';

  return (
    <div
      role="region"
      aria-roledescription={isMulti ? 'carousel' : undefined}
      aria-label={ariaLabel}
      data-slide-count={count}
      data-active-index={safeIndex}
      className={cx(
        'group relative overflow-hidden rounded-[var(--radius-md)] bg-sand shadow-[var(--shadow-lg)] select-none',
        aspectClassName,
        className
      )}
      onMouseEnter={() => isMulti && setPaused(true)}
      onMouseLeave={() => isMulti && setPaused(false)}
      onFocusCapture={() => isMulti && setPaused(true)}
      onBlurCapture={(e) => {
        if (isMulti && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onTouchStart={(e) => {
        if (!isMulti) return;
        setPaused(true);
        const touch = e.touches[0];
        if (touch) {
          touchStartRef.current = { x: touch.clientX, y: touch.clientY };
        }
      }}
      onTouchEnd={(e) => {
        if (!isMulti) return;
        const touch = e.changedTouches[0];
        if (touch && touchStartRef.current) {
          const dx = touch.clientX - touchStartRef.current.x;
          const dy = touch.clientY - touchStartRef.current.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) {
              goNext();
            } else {
              goPrev();
            }
          }
        }
        touchStartRef.current = null;
        setPaused(false);
      }}
      onTouchCancel={() => {
        touchStartRef.current = null;
        if (isMulti) setPaused(false);
      }}
    >
      {normalizedSlides.map((slide, idx) => {
        const isActive = idx === safeIndex;
        return (
          <div
            key={slide.id || `${slide.url}-${idx}`}
            aria-hidden={!isActive}
            className={cx(
              reduced ? 'transition-none' : 'transition-opacity duration-500 ease-out',
              isActive
                ? 'relative z-[1] w-full opacity-100'
                : 'pointer-events-none absolute inset-0 z-0 flex items-center justify-center opacity-0'
            )}
          >
            <SmartImage
              src={slide.url}
              fallbackSrc={fallbackUrl}
              alt={slide.alt_text?.trim() || fallbackAlt}
              optimizeWidth={optimizeWidth}
              sizes={sizes}
              loading={idx === 0 ? loading : 'eager'}
              containerClassName={isActive ? 'w-full' : 'flex size-full items-center justify-center'}
              className={isActive ? 'block h-auto w-full object-contain' : 'max-h-full max-w-full object-contain'}
            />
          </div>
        );
      })}

      {/* Subtle legibility gradient when caption or controls are visible */}
      {(captionText || (isMulti && showControls)) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/35 via-transparent to-black/15"
        />
      )}

      {/* Optional Branch / Slide Caption Pill */}
      {captionText && (
        <div className="pointer-events-none absolute left-3 top-3 z-[3] sm:left-4 sm:top-4">
          <span className="inline-flex items-center rounded-full border border-cream/25 bg-ink/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-cream backdrop-blur-sm sm:text-[12px]">
            {captionText}
          </span>
        </div>
      )}

      {/* Prev / Next hover arrows (desktop & keyboard accessible) */}
      {isMulti && showControls && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-[4] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-ink/60 text-cream opacity-0 backdrop-blur-sm transition-all duration-200 hover:bg-ink/85 focus-visible:opacity-100 group-hover:opacity-100 sm:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-[4] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-ink/60 text-cream opacity-0 backdrop-blur-sm transition-all duration-200 hover:bg-ink/85 focus-visible:opacity-100 group-hover:opacity-100 sm:inline-flex"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Subtle Bottom Pagination Dots */}
      {isMulti && showControls && (
        <div
          className="absolute bottom-3 left-1/2 z-[4] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/50 px-2.5 py-1.5 backdrop-blur-sm"
          role="tablist"
          aria-label="Select slide"
        >
          {normalizedSlides.map((slide, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`dot-${slide.id || idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Go to slide ${idx + 1}${slide.caption ? `: ${slide.caption}` : ''}`}
                onClick={() => setActiveIndex(idx)}
                className={cx(
                  'h-2 rounded-full transition-all duration-200',
                  isSelected ? 'w-5 bg-cream' : 'w-2 bg-cream/50 hover:bg-cream/80'
                )}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
