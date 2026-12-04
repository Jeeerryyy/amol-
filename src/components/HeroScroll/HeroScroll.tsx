import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronsDown } from 'lucide-react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { Link } from 'react-router-dom';
import { useMediaQuery, useReducedMotion } from '../../lib/hooks';

const TOTAL_FRAMES = 125;

function frameSrc(indexZeroBased: number): string {
  const num = Math.min(TOTAL_FRAMES, Math.max(1, indexZeroBased + 1));
  return `/hero-frames/ezgif-frame-${String(num).padStart(3, '0')}.jpg`;
}

let portraitScratchCanvas: HTMLCanvasElement | null = null;

function drawHeroFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number
) {
  const iw = img.naturalWidth || 1280;
  const ih = img.naturalHeight || 720;
  if (!iw || !ih || !cw || !ch) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isPortrait = cw / ch < 1.15;

  if (!isPortrait) {
    const scale = Math.max(cw / iw, ch / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (cw - drawW) / 2;
    const dy = (ch - drawH) * 0.52;

    ctx.fillStyle = '#E8D3B4';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, drawW, drawH);
    return;
  }

  // Portrait mobile/tablet: fit full width (cropping only 1.5% edge bleed) so all 5 handis + tumblers + plates appear in full
  const sx = iw * 0.015;
  const sw = iw * 0.97;
  const drawW = Math.ceil(cw);
  const drawH = Math.ceil((ih / sw) * drawW);
  const dy = Math.max(ch * 0.285, (ch - drawH) * 0.46);
  const seamY = dy + drawH;

  // 1. Sunlit cream studio wall (#E8D3B4) + gentle diagonal botanical shadow rays
  ctx.fillStyle = '#E8D3B4';
  ctx.fillRect(0, 0, cw, seamY + 40);

  const sunRays = ctx.createLinearGradient(0, 0, cw * 0.85, seamY);
  sunRays.addColorStop(0, 'rgba(42, 23, 16, 0.06)');
  sunRays.addColorStop(0.24, 'rgba(42, 23, 16, 0)');
  sunRays.addColorStop(0.42, 'rgba(42, 23, 16, 0.045)');
  sunRays.addColorStop(0.68, 'rgba(42, 23, 16, 0)');
  ctx.fillStyle = sunRays;
  ctx.fillRect(0, 0, cw, dy + 60);

  // 2. Dark studio backdrop under front marble table edge behind the stacked buttons
  const fillH = Math.max(0, ch - seamY);
  const extTop = seamY - 34;
  if (fillH > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, extTop, cw, ch - extTop);
    ctx.clip();

    const underTable = ctx.createLinearGradient(0, seamY, 0, ch);
    underTable.addColorStop(0, '#3C2416');
    underTable.addColorStop(0.22, '#24130B');
    underTable.addColorStop(1, '#140A05');
    ctx.fillStyle = underTable;
    ctx.fillRect(0, extTop, cw, ch - extTop);

    // Front marble slab extension (~36px below plates) dropping softly into dark studio shadow
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.filter = 'blur(8px)';
    ctx.translate(0, extTop + 76);
    ctx.scale(1, -1);
    ctx.drawImage(img, iw * 0.03, ih * 0.94, iw * 0.94, ih * 0.055, -16, 0, cw + 32, 62);
    ctx.restore();

    const tableEdgeShadow = ctx.createLinearGradient(0, seamY - 8, 0, seamY + 56);
    tableEdgeShadow.addColorStop(0, 'rgba(42, 23, 16, 0)');
    tableEdgeShadow.addColorStop(0.55, 'rgba(30, 16, 9, 0.85)');
    tableEdgeShadow.addColorStop(1, '#1E1009');
    ctx.fillStyle = tableEdgeShadow;
    ctx.fillRect(0, seamY - 8, cw, 68);

    ctx.restore();
  }

  // 3. Composite full tableware photography with soft top & bottom alpha feathering
  if (typeof document !== 'undefined') {
    if (!portraitScratchCanvas) portraitScratchCanvas = document.createElement('canvas');
    if (portraitScratchCanvas.width !== drawW || portraitScratchCanvas.height !== drawH) {
      portraitScratchCanvas.width = drawW;
      portraitScratchCanvas.height = drawH;
    }
    const sctx = portraitScratchCanvas.getContext('2d');
    if (sctx) {
      sctx.clearRect(0, 0, drawW, drawH);
      sctx.globalCompositeOperation = 'source-over';
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(img, sx, 0, sw, ih, 0, 0, drawW, drawH);

      const maskGrad = sctx.createLinearGradient(0, 0, 0, drawH);
      const topStop = Math.min(0.16, 26 / drawH);
      const botStop = Math.max(0.76, 1 - 28 / drawH);
      maskGrad.addColorStop(0, 'rgba(0,0,0,0)');
      maskGrad.addColorStop(topStop, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(botStop, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');

      sctx.globalCompositeOperation = 'destination-in';
      sctx.fillStyle = maskGrad;
      sctx.fillRect(0, 0, drawW, drawH);

      ctx.drawImage(portraitScratchCanvas, 0, dy);
      return;
    }
  }

  ctx.drawImage(img, sx, 0, sw, ih, 0, dy, drawW, drawH);
}

export function HeroScroll() {
  const reduced = useReducedMotion();
  const isMobileViewport = useMediaQuery('(max-width: 639px)');
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<Array<HTMLImageElement | null>>(new Array(TOTAL_FRAMES).fill(null));
  const activeFrameRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const [displayFrame, setDisplayFrame] = useState<number>(1);
  const [scrollStarted, setScrollStarted] = useState<boolean>(false);
  const [titleHidden, setTitleHidden] = useState<boolean>(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const titleOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0]);
  const titleY = useTransform(scrollYProgress, [0, 0.22], [0, -24]);

  const renderFrame = useCallback((targetIdx: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    let img = framesRef.current[targetIdx];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let delta = 1; delta < TOTAL_FRAMES; delta++) {
        const back = framesRef.current[targetIdx - delta];
        if (back && back.complete && back.naturalWidth > 0) {
          img = back;
          break;
        }
        const fwd = framesRef.current[targetIdx + delta];
        if (fwd && fwd.complete && fwd.naturalWidth > 0) {
          img = fwd;
          break;
        }
      }
    }

    if (img && img.complete && img.naturalWidth > 0) {
      drawHeroFrame(ctx, img, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    if (reduced) return;
    let cancelled = false;

    const loadOne = (idx: number) =>
      new Promise<void>((resolve) => {
        if (cancelled) return resolve();
        const existing = framesRef.current[idx];
        if (existing && existing.complete) return resolve();

        const img = new Image();
        img.decoding = 'async';
        img.onload = async () => {
          try {
            if (typeof img.decode === 'function') await img.decode();
          } catch {
            // Proceed cleanly
          }
          if (cancelled) return resolve();
          framesRef.current[idx] = img;
          if (idx === 0 || idx === activeFrameRef.current) {
            renderFrame(activeFrameRef.current);
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = frameSrc(idx);
      });

    const preloadSequence = async () => {
      const priority: number[] = [0];
      for (let i = 8; i < TOTAL_FRAMES; i += 8) priority.push(i);
      priority.push(TOTAL_FRAMES - 1);
      await Promise.all(priority.map(loadOne));

      const rest: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!framesRef.current[i]) rest.push(i);
      }
      const batchSize = 10;
      for (let i = 0; i < rest.length; i += batchSize) {
        if (cancelled) break;
        await Promise.all(rest.slice(i, i + batchSize).map(loadOne));
      }
    };

    preloadSequence();

    const onResize = () => renderFrame(activeFrameRef.current);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced, renderFrame]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (reduced) return;
    const clamped = Math.min(1, Math.max(0, latest));
    const idx = Math.min(TOTAL_FRAMES - 1, Math.round(clamped * (TOTAL_FRAMES - 1)));
    setScrollStarted(clamped > 0.08);
    setTitleHidden(clamped >= 0.2);
    if (idx !== activeFrameRef.current) {
      activeFrameRef.current = idx;
      setDisplayFrame(idx + 1);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => renderFrame(idx));
    }
  });

  return (
    <section
      ref={containerRef}
      id="hero-scroll-section"
      data-hero-frame={reduced ? 95 : displayFrame}
      data-title-faded={titleHidden && !isMobileViewport ? 'true' : 'false'}
      className={
        reduced
          ? 'relative min-h-[88svh] w-full bg-[#E8D3B4] text-cream'
          : 'relative h-[215vh] w-full bg-[#E8D3B4] text-cream'
      }
    >
      <div
        className={
          reduced
            ? 'relative flex min-h-[88svh] w-full flex-col justify-between overflow-hidden'
            : 'sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden'
        }
      >
        {/* Instant LCP Wall -> Under-Table Backdrop + Uncropped Handi Fallback */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#E8D3B4_0%,#E8D3B4_48%,#3C2416_62%,#140A05_100%)]"
        />
        <img
          src={reduced ? frameSrc(94) : frameSrc(0)}
          alt="Amol Veg Resto signature copper handis opening over a dining table"
          decoding="sync"
          className="pointer-events-none absolute inset-0 size-full object-contain object-center [mask-image:linear-gradient(to_bottom,transparent_0%,black_12%,black_84%,transparent_100%)] sm:object-cover sm:object-[50%_52%] sm:[mask-image:none]"
        />

        {/* Scroll-Scrubbed High-Resolution Canvas */}
        {!reduced && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
          />
        )}

        {/* Top-Left Botanical Branch + Soft Dappled Shadow */}
        <img
          src="/images/botanical-leaf.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[46px] -left-4 z-10 w-40 opacity-95 drop-shadow-[14px_24px_12px_rgba(42,23,16,0.22)] select-none sm:w-44 md:w-56 lg:w-72"
        />

        {/* Subtle Bottom-Right Foreground Bokeh Foliage Accent (Mobile Editorial Depth) */}
        <img
          src="/images/botanical-leaf.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-6 z-10 w-44 rotate-[192deg] opacity-85 blur-[3px] select-none sm:hidden"
        />

        {/* Top Zone: Locked on Mobile Scroll / Fades on Desktop Lid-Lift */}
        <motion.div
          id="hero-title-block"
          style={reduced || isMobileViewport ? undefined : { opacity: titleOpacity, y: titleY }}
          className="container-page relative z-20 flex flex-col items-center pt-[84px] text-center sm:pt-[96px]"
        >
          <motion.h1
            aria-label="Amol Veg Resto"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ fontFamily: 'var(--font-serif-hero)' }}
            className="text-[clamp(40px,11vw,48px)] leading-[1.04] font-bold tracking-[0.03em] text-roast uppercase sm:text-[clamp(44px,5.6vw,72px)] sm:leading-none"
          >
            AMOL
            <br className="sm:hidden" />{' '}
            VEG RESTO
          </motion.h1>

          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="mt-3 flex w-full max-w-[300px] items-center justify-center gap-3 sm:mt-3 sm:max-w-[540px] sm:gap-5"
          >
            <span className="h-[1px] flex-1 bg-roast/30" aria-hidden="true" />
            <p className="shrink-0 text-[10px] leading-snug font-semibold tracking-[0.2em] text-espresso uppercase sm:text-[12px] sm:tracking-[0.22em]">
              PURE VEG CUISINE
              <br className="sm:hidden" />{' '}
              FOR EVERY OCCASION
            </p>
            <span className="h-[1px] flex-1 bg-roast/30" aria-hidden="true" />
          </motion.div>
        </motion.div>

        {/* Bottom Zone: Solid Orange CTA + Frosted Acrylic Glass Outlined CTA */}
        <div className="container-page relative z-20 flex flex-col items-center pb-9 text-center sm:pb-7">
          <div className="flex w-full max-w-[305px] flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4">
            <a
              href="/menu/"
              className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#EC711F_0%,#D45A10_100%)] px-6 text-[15px] font-semibold tracking-[0.02em] text-white shadow-[0_8px_22px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] transition-[transform,background-color] duration-150 active:translate-y-0.5 sm:w-auto sm:min-w-[205px] sm:rounded-[12px] sm:bg-orange sm:bg-none sm:text-[14px] sm:font-bold sm:tracking-[0.06em] sm:text-roast sm:uppercase sm:shadow-[0_6px_18px_rgba(42,23,16,0.34)] hov:-translate-y-0.5 sm:hov:bg-cream"
            >
              <span>Explore Menu</span>
              <ArrowRight className="size-4" aria-hidden />
            </a>

            <Link
              to="/contact"
              className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-[14px] border border-cream/55 bg-white/[0.07] px-6 text-[15px] font-medium tracking-[0.02em] text-cream shadow-[0_6px_20px_rgba(0,0,0,0.35)] backdrop-blur-md backdrop-saturate-150 transition-[transform,background-color] duration-150 active:translate-y-0.5 sm:w-auto sm:min-w-[205px] sm:rounded-[12px] sm:border-0 sm:bg-cream sm:text-[14px] sm:font-bold sm:tracking-[0.06em] sm:text-roast sm:uppercase sm:shadow-[0_6px_18px_rgba(42,23,16,0.34)] sm:backdrop-blur-none hov:bg-cream/15 sm:hov:bg-sand"
            >
              Reserve a Table
            </Link>
          </div>

          {!reduced && (
            <div
              className={
                scrollStarted
                  ? 'pointer-events-none mt-4 hidden flex-col items-center gap-1 opacity-0 transition-opacity duration-300 sm:flex'
                  : 'pointer-events-none mt-4 hidden flex-col items-center gap-1 opacity-95 transition-opacity duration-300 sm:flex'
              }
            >
              <span className="text-[11px] font-semibold tracking-[0.22em] text-cream uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                Scroll to lift the lids
              </span>
              <ChevronsDown className="size-4 animate-bounce text-cream/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]" aria-hidden />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroScroll;
