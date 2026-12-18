import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../lib/hooks';

const MARQUEE_RESUME_DELAY_MS = 1600;
const MARQUEE_HOVER_RESUME_DELAY_MS = 150;
const MARQUEE_DRAG_THRESHOLD_PX = 5;

function wrapOffset(value: number, loopWidth: number): number {
  if (loopWidth <= 0) return 0;
  return ((value % loopWidth) + loopWidth) % loopWidth;
}

export interface ContinuousMarqueeProps<T> {
  items: readonly T[];
  getKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number, isClone: boolean) => ReactNode;
  ariaLabel: string;
  id?: string;
  className?: string;
  itemClassName?: string;
  /** Movement speed in pixels per second. Default: 48 */
  speedPxPerSec?: number;
  /** 'left' moves content right-to-left; 'right' moves content left-to-right. Default: 'left' */
  direction?: 'left' | 'right';
  reduced?: boolean;
}

/**
 * Lightweight, zero-dependency continuous marquee carousel using requestAnimationFrame.
 * Supports seamless wrapping across any item count/viewport width, hover/touch/focus pause,
 * horizontal pointer drag & wheel scrolling, and prefers-reduced-motion fallback.
 */
export function ContinuousMarquee<T>({
  items,
  getKey,
  renderItem,
  ariaLabel,
  id,
  className,
  itemClassName,
  speedPxPerSec = 48,
  direction = 'left',
  reduced = false,
}: ContinuousMarqueeProps<T>) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const primaryGroupRef = useRef<HTMLDivElement>(null);

  const offsetRef = useRef<number>(0);
  const loopWidthRef = useRef<number>(0);
  const pauseStateRef = useRef({ hover: false, hold: false, touch: false, focus: false, hidden: false });
  const resumeAtRef = useRef<number>(0);
  const suppressClickRef = useRef<boolean>(false);
  const suppressResetTimerRef = useRef<number | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [cloneCount, setCloneCount] = useState(2);

  const delayResume = useCallback((ms: number) => {
    const target = performance.now() + ms;
    if (target > resumeAtRef.current) {
      resumeAtRef.current = target;
    }
  }, []);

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

    if (reduced || items.length === 0) {
      offsetRef.current = 0;
      loopWidthRef.current = 0;
      track.style.transform = '';
      return;
    }

    const updateMetrics = () => {
      const pw = primary.getBoundingClientRect().width;
      const vw = viewport.getBoundingClientRect().width;
      if (pw > 0) {
        loopWidthRef.current = pw;
        const neededClones = vw > 0 ? Math.max(1, Math.min(8, Math.ceil(vw / pw) + 1)) : 2;
        setCloneCount((prev) => (prev === neededClones ? prev : neededClones));
        offsetRef.current = wrapOffset(offsetRef.current, pw);
        applyTransform();
      }
    };

    updateMetrics();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(updateMetrics) : null;
    ro?.observe(primary);
    ro?.observe(viewport);
    window.addEventListener('resize', updateMetrics, { passive: true });

    const onVisibilityChange = () => {
      pauseStateRef.current.hidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onWheel = (e: WheelEvent) => {
      const lw = loopWidthRef.current;
      if (lw <= 0) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
        e.preventDefault();
        offsetRef.current = wrapOffset(offsetRef.current + e.deltaX, lw);
        applyTransform();
        delayResume(MARQUEE_RESUME_DELAY_MS);
      }
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();
    const velocity = direction === 'right' ? -Math.abs(speedPxPerSec) : Math.abs(speedPxPerSec);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const p = pauseStateRef.current;
      const lw = loopWidthRef.current;
      if (!p.hover && !p.hold && !p.touch && !p.focus && !p.hidden && lw > 0 && now >= resumeAtRef.current) {
        offsetRef.current = wrapOffset(offsetRef.current + velocity * dt, lw);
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
  }, [applyTransform, delayResume, direction, items, reduced, speedPxPerSec]);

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
    delayResume(MARQUEE_RESUME_DELAY_MS);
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

      if (!active.dragged && Math.abs(dx) > MARQUEE_DRAG_THRESHOLD_PX) {
        active.dragged = true;
        setIsDragging(true);
      }

      if (active.dragged && loopWidthRef.current > 0) {
        offsetRef.current = wrapOffset(active.startOffset - dx, loopWidthRef.current);
        applyTransform();
        delayResume(MARQUEE_RESUME_DELAY_MS);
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
      delayResume(MARQUEE_RESUME_DELAY_MS);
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

  if (!items.length) return null;

  return (
    <div
      id={id}
      ref={viewportRef}
      className={cx('amol-marquee-viewport', isDragging && 'is-dragging', className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onTouchStart={() => {
        pauseStateRef.current.touch = true;
        delayResume(MARQUEE_RESUME_DELAY_MS);
      }}
      onTouchEnd={() => {
        pauseStateRef.current.touch = false;
        delayResume(MARQUEE_RESUME_DELAY_MS);
      }}
      onTouchCancel={() => {
        pauseStateRef.current.touch = false;
        delayResume(MARQUEE_RESUME_DELAY_MS);
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') pauseStateRef.current.hover = true;
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          pauseStateRef.current.hover = false;
          delayResume(MARQUEE_HOVER_RESUME_DELAY_MS);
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
          delayResume(MARQUEE_HOVER_RESUME_DELAY_MS);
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
      <div ref={trackRef} className="amol-marquee-track">
        <div ref={primaryGroupRef} className="amol-marquee-group">
          {items.map((item, idx) => (
            <div key={`primary-${getKey(item, idx)}`} className={cx('amol-marquee-item', itemClassName)}>
              {renderItem(item, idx, false)}
            </div>
          ))}
        </div>

        {!reduced &&
          Array.from({ length: cloneCount }, (_, cloneIdx) => (
            <div key={`clone-group-${cloneIdx}`} className="amol-marquee-group" aria-hidden="true">
              {items.map((item, idx) => (
                <div
                  key={`clone-${cloneIdx}-${getKey(item, idx)}`}
                  className={cx('amol-marquee-item', itemClassName)}
                >
                  {renderItem(item, idx, true)}
                </div>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}

export default ContinuousMarquee;
