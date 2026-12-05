import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronsDown } from 'lucide-react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { Link } from 'react-router-dom';
import { useMediaQuery, useReducedMotion } from '../../lib/hooks';
import { getNetworkProfile } from '../../utils/network';

const TOTAL_FRAMES = 125;

function frameSrc(indexZeroBased: number): string {
  const num = Math.min(TOTAL_FRAMES, Math.max(1, indexZeroBased + 1));
  return `/hero-frames/ezgif-frame-${String(num).padStart(3, '0')}.jpg`;
}

let portraitScratchCanvas: HTMLCanvasElement | null = null;
let portraitStoneTileCanvas: HTMLCanvasElement | null = null;
let portraitStoneTileSize = 0;

/**
 * Generate a seamless, non-streaking organic brown granite micro-texture tile matching
 * the real photographed marble table (speckled quartz flecks & subtle mineral depth).
 */
function getNaturalGranitePattern(
  ctx: CanvasRenderingContext2D,
  cw: number
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const tileSize = Math.max(220, Math.min(360, Math.round(cw * 0.45)));

  if (!portraitStoneTileCanvas) {
    portraitStoneTileCanvas = document.createElement('canvas');
  }

  if (portraitStoneTileSize !== tileSize || portraitStoneTileCanvas.width !== tileSize) {
    portraitStoneTileCanvas.width = tileSize;
    portraitStoneTileCanvas.height = tileSize;
    const tctx = portraitStoneTileCanvas.getContext('2d');
    if (tctx) {
      // Base warm golden-walnut granite tone matching the upper lit tabletop edge (#6A4227)
      tctx.fillStyle = '#6A4227';
      tctx.fillRect(0, 0, tileSize, tileSize);

      // Deterministic PRNG for zero-flicker, wrap-around seamless marble clouds & speckles
      let seed = 0x9e3779b9;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const drawWrappedCircle = (cx: number, cy: number, r: number, color: string) => {
        for (const ox of [-tileSize, 0, tileSize]) {
          for (const oy of [-tileSize, 0, tileSize]) {
            const px = cx + ox;
            const py = cy + oy;
            if (px + r < 0 || px - r > tileSize || py + r < 0 || py - r > tileSize) continue;
            tctx.fillStyle = color;
            tctx.beginPath();
            tctx.arc(px, py, r, 0, Math.PI * 2);
            tctx.fill();
          }
        }
      };

      // 1. Soft organic mineral blotches (subtle depth variation without directional lines)
      for (let i = 0; i < 42; i++) {
        const cx = rand() * tileSize;
        const cy = rand() * tileSize;
        const r = 18 + rand() * 34;
        const warm = rand() > 0.48;
        const g = tctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        if (warm) {
          g.addColorStop(0, `rgba(124, 77, 45, ${(0.07 + rand() * 0.08).toFixed(3)})`);
          g.addColorStop(1, 'rgba(124, 77, 45, 0)');
        } else {
          g.addColorStop(0, `rgba(34, 16, 7, ${(0.10 + rand() * 0.10).toFixed(3)})`);
          g.addColorStop(1, 'rgba(34, 16, 7, 0)');
        }
        tctx.fillStyle = g;
        tctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }

      // 2. Fine dark obsidian stone flecks
      for (let i = 0; i < 650; i++) {
        const cx = rand() * tileSize;
        const cy = rand() * tileSize;
        const r = 0.6 + rand() * 1.4;
        const alpha = (0.14 + rand() * 0.22).toFixed(2);
        drawWrappedCircle(cx, cy, r, `rgba(22, 10, 4, ${alpha})`);
      }

      // 3. Subtle warm amber & cream quartz micro-speckles matching photographed marble grain
      for (let i = 0; i < 480; i++) {
        const cx = rand() * tileSize;
        const cy = rand() * tileSize;
        const r = 0.5 + rand() * 1.25;
        const bright = rand() > 0.65;
        const alpha = bright ? (0.09 + rand() * 0.14).toFixed(2) : (0.10 + rand() * 0.14).toFixed(2);
        const col = bright ? `rgba(226, 178, 130, ${alpha})` : `rgba(168, 110, 68, ${alpha})`;
        drawWrappedCircle(cx, cy, r, col);
      }

      portraitStoneTileSize = tileSize;
    }
  }

  return ctx.createPattern(portraitStoneTileCanvas, 'repeat');
}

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

  // Portrait mobile/tablet: fit tableware cleanly edge-to-edge on sunlit studio wall & seamless walnut table
  const sx = iw * 0.025;
  const sw = iw * 0.95;
  const drawW = Math.ceil(cw);
  const drawH = Math.ceil((ih / sw) * drawW);
  const dy = Math.round(Math.max(ch * 0.255, Math.min(ch * 0.32, ch * 0.57 - drawH * 0.85)));
  const seamY = dy + drawH;

  // 1. Warm sunlit ivory-cream studio wall smoothly harmonized with frame backdrop (#EFE0C9 / #F6DEC2)
  const wallGrad = ctx.createRadialGradient(cw * 0.5, dy * 0.95, cw * 0.06, cw * 0.5, dy * 0.72, Math.max(cw, seamY) * 0.92);
  wallGrad.addColorStop(0, '#F8E3CA');
  wallGrad.addColorStop(0.52, '#F1D9BE');
  wallGrad.addColorStop(1, '#EAD1B5');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, cw, seamY + 40);

  // Subtle diagonal sunlit window-blind rays on upper-right wall matching studio lighting
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, cw, dy + drawH * 0.58);
  ctx.clip();
  const rayBands = ctx.createLinearGradient(cw * 0.18, 0, cw * 1.04, dy + drawH * 0.45);
  rayBands.addColorStop(0, 'rgba(92, 46, 18, 0)');
  rayBands.addColorStop(0.46, 'rgba(92, 46, 18, 0.04)');
  rayBands.addColorStop(0.57, 'rgba(255, 245, 234, 0.20)');
  rayBands.addColorStop(0.68, 'rgba(92, 46, 18, 0.048)');
  rayBands.addColorStop(0.80, 'rgba(255, 245, 234, 0.16)');
  rayBands.addColorStop(0.92, 'rgba(92, 46, 18, 0.04)');
  rayBands.addColorStop(1, 'rgba(92, 46, 18, 0)');
  ctx.fillStyle = rayBands;
  ctx.fillRect(0, 0, cw, dy + drawH * 0.58);
  ctx.restore();

  // 2. Seamless dark walnut granite tabletop extending smoothly from foreground plates down behind the pill buttons
  const tableTopStart = dy + Math.round(drawH * 0.80);
  if (ch > tableTopStart) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, tableTopStart, cw, ch - tableTopStart);
    ctx.clip();

    // Base granite matching illuminated tabletop edge (#6A4227)
    ctx.fillStyle = '#6A4227';
    ctx.fillRect(0, tableTopStart, cw, ch - tableTopStart);

    // Paint seamless non-streaking speckled marble grain across entire foreground tabletop
    const stonePattern = getNaturalGranitePattern(ctx, cw);
    if (stonePattern) {
      ctx.fillStyle = stonePattern;
      ctx.fillRect(0, tableTopStart, cw, ch - tableTopStart);
    }

    // Match left-to-right ambient illumination of photographed granite edge smoothly
    const horizTone = ctx.createLinearGradient(0, seamY, cw, seamY);
    horizTone.addColorStop(0, 'rgba(34, 17, 7, 0.45)');
    horizTone.addColorStop(0.24, 'rgba(148, 98, 60, 0.30)');
    horizTone.addColorStop(0.54, 'rgba(174, 118, 72, 0.42)');
    horizTone.addColorStop(0.84, 'rgba(154, 102, 63, 0.32)');
    horizTone.addColorStop(1, 'rgba(92, 54, 28, 0.22)');
    ctx.fillStyle = horizTone;
    ctx.fillRect(0, tableTopStart, cw, ch - tableTopStart);

    // Soft wide overhead bounce below plates spanning seamlessly past seamY
    const centerGlow = ctx.createRadialGradient(cw * 0.52, seamY - 10, cw * 0.08, cw * 0.52, seamY + 68, cw * 0.85);
    centerGlow.addColorStop(0, 'rgba(196, 128, 72, 0.34)');
    centerGlow.addColorStop(0.5, 'rgba(138, 78, 36, 0.14)');
    centerGlow.addColorStop(1, 'rgba(38, 16, 5, 0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, tableTopStart, cw, ch - tableTopStart);

    // Smooth zero-kink quadratic depth gradient from tableTopStart all the way to bottom (eliminates Mach line at seamY)
    const depthShade = ctx.createLinearGradient(0, tableTopStart, 0, ch);
    depthShade.addColorStop(0, 'rgba(42, 20, 8, 0)');
    depthShade.addColorStop(0.22, 'rgba(44, 21, 9, 0.08)');
    depthShade.addColorStop(0.42, 'rgba(40, 18, 7, 0.30)');
    depthShade.addColorStop(0.70, 'rgba(32, 14, 5, 0.68)');
    depthShade.addColorStop(1, 'rgba(20, 8, 2, 0.90)');
    ctx.fillStyle = depthShade;
    ctx.fillRect(0, tableTopStart, cw, ch - tableTopStart);

    ctx.restore();
  }

  // 3. Composite full tableware photography with wide organic edge feathering onto speckled granite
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

      // Subtle warm peach ambient glow matching #F1D9BE wall seamlessly without darkening
      const wallTint = sctx.createLinearGradient(0, 0, 0, drawH * 0.48);
      wallTint.addColorStop(0, 'rgba(248, 222, 194, 0.38)');
      wallTint.addColorStop(1, 'rgba(248, 222, 194, 0)');
      sctx.globalCompositeOperation = 'soft-light';
      sctx.fillStyle = wallTint;
      sctx.fillRect(0, 0, drawW, drawH * 0.48);

      // Wide gentle S-curve bottom feather (0.83 -> 0.975) so there is zero visible transition edge
      const maskGrad = sctx.createLinearGradient(0, 0, 0, drawH);
      maskGrad.addColorStop(0, 'rgba(0,0,0,0)');
      maskGrad.addColorStop(0.22, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(0.83, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(0.90, 'rgba(0,0,0,0.68)');
      maskGrad.addColorStop(0.95, 'rgba(0,0,0,0.22)');
      maskGrad.addColorStop(0.98, 'rgba(0,0,0,0)');

      sctx.globalCompositeOperation = 'destination-in';
      sctx.fillStyle = maskGrad;
      sctx.fillRect(0, 0, drawW, drawH);

      // Wide elliptical corner feather gently removing the bottom-left dark bevel shelf
      sctx.save();
      sctx.translate(0, drawH);
      sctx.scale(2.1, 0.86);
      const bevelR = drawW * 0.16;
      const leftCornerFade = sctx.createRadialGradient(0, 0, 0, 0, 0, bevelR);
      leftCornerFade.addColorStop(0, 'rgba(0,0,0,1)');
      leftCornerFade.addColorStop(0.5, 'rgba(0,0,0,0.68)');
      leftCornerFade.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.globalCompositeOperation = 'destination-out';
      sctx.fillStyle = leftCornerFade;
      sctx.fillRect(-bevelR, -bevelR, bevelR * 2, bevelR * 2);
      sctx.restore();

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
      const { isUltraSlow, isSlow } = getNetworkProfile();

      // Always fetch Frame 0 immediately so hero visual paints ASAP
      await loadOne(0);
      if (cancelled) return;

      if (isUltraSlow) {
        // Save-Data / 2G: load only 4 evenly spaced keyframes (~95% less bandwidth)
        await Promise.all([31, 62, 93, TOTAL_FRAMES - 1].map(loadOne));
        return;
      }

      if (isSlow) {
        // 3G: load sparse stride-5 keyframes in small non-blocking batches
        const keyframes: number[] = [];
        for (let i = 5; i < TOTAL_FRAMES; i += 5) keyframes.push(i);
        keyframes.push(TOTAL_FRAMES - 1);
        for (let i = 0; i < keyframes.length; i += 4) {
          if (cancelled) break;
          await Promise.all(keyframes.slice(i, i + 4).map(loadOne));
        }
        return;
      }

      const priority: number[] = [];
      for (let i = 8; i < TOTAL_FRAMES; i += 8) priority.push(i);
      priority.push(TOTAL_FRAMES - 1);
      await Promise.all(priority.map(loadOne));

      // Defer remaining frames after a short yield so LCP images & API calls take precedence
      await new Promise((r) => setTimeout(r, 120));
      const rest: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!framesRef.current[i]) rest.push(i);
      }
      const batchSize = 6;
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
        {/* Instant LCP Wall -> Glossy Walnut Table Backdrop + Uncropped Handi Fallback */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#F5D6B7_0%,#FBE3C9_34%,#723B19_56%,#411C08_82%,#2D1104_100%)] sm:bg-[linear-gradient(180deg,#E8D3B4_0%,#E8D3B4_48%,#3C2416_62%,#140A05_100%)]"
        />
        <img
          src={reduced ? frameSrc(94) : frameSrc(0)}
          alt="Amol Veg Resto signature copper handis opening over a dining table"
          decoding="sync"
          className="pointer-events-none absolute inset-0 size-full object-contain object-center [mask-image:linear-gradient(to_bottom,transparent_0%,black_16%,black_82%,transparent_100%)] sm:object-cover sm:object-[50%_52%] sm:[mask-image:none]"
        />

        {/* Scroll-Scrubbed High-Resolution Canvas */}
        {!reduced && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
          />
        )}

        {/* Top-Left Lush Botanical Branch Accent (compact corner framing clear of AMOL lettering) */}
        <img
          src="/images/botanical-leaf.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[46px] -left-6 z-10 w-36 brightness-[0.94] contrast-[1.08] saturate-[1.16] drop-shadow-[10px_18px_12px_rgba(42,23,16,0.2)] select-none sm:top-[46px] sm:-left-4 sm:w-44 sm:brightness-100 sm:contrast-100 sm:saturate-100 md:w-56 lg:w-72"
        />

        {/* Top Zone: Chiseled Cinzel Brand Lockup & Editorial Rules on Mobile / Fades on Desktop Lid-Lift */}
        <motion.div
          id="hero-title-block"
          style={reduced || isMobileViewport ? undefined : { opacity: titleOpacity, y: titleY }}
          className="container-page relative z-20 flex flex-col items-center pt-[86px] text-center sm:pt-[96px]"
        >
          <motion.h1
            aria-label="Amol Veg Resto"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{
              fontFamily: isMobileViewport
                ? "'Cinzel', var(--font-serif-hero)"
                : 'var(--font-serif-hero)',
            }}
            className="text-[clamp(41px,11.2vw,48px)] leading-[1.04] font-bold tracking-[0.04em] text-[#281209] uppercase sm:text-[clamp(44px,5.6vw,72px)] sm:leading-none sm:tracking-[0.03em] sm:text-roast"
          >
            AMOL
            <br className="sm:hidden" />{' '}
            VEG RESTO
          </motion.h1>

          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="mt-2.5 flex w-full max-w-[330px] items-center justify-center gap-4 sm:mt-3 sm:max-w-[540px] sm:gap-5"
          >
            <span className="h-[1px] flex-1 bg-[#3D2214]/60 sm:bg-roast/30" aria-hidden="true" />
            <p className="shrink-0 font-['Montserrat',var(--font-sans)] text-[11px] leading-[1.6] font-medium tracking-[0.23em] text-[#2D180C] uppercase sm:font-sans sm:text-[12px] sm:leading-snug sm:font-semibold sm:tracking-[0.22em] sm:text-espresso">
              PURE VEG CUISINE
              <br className="sm:hidden" />{' '}
              FOR EVERY OCCASION
            </p>
            <span className="h-[1px] flex-1 bg-[#3D2214]/60 sm:bg-roast/30" aria-hidden="true" />
          </motion.div>
        </motion.div>

        {/* Bottom Zone: Lifted cleanly onto the tabletop foreground on mobile; pinned cleanly at bottom on desktop */}
        <div className="container-page relative z-20 flex flex-col items-center pb-[clamp(64px,16svh,148px)] text-center sm:pb-7">
          <div className="flex w-full max-w-[294px] flex-col gap-3.5 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4">
            <a
              href="/menu/"
              className="round inline-flex h-[48px] w-full shrink-0 items-center justify-center gap-3 rounded-full bg-[linear-gradient(180deg,#EA751D_0%,#DA6210_100%)] px-7 font-['Montserrat',var(--font-sans)] text-[13.5px] font-medium tracking-[0.16em] text-white uppercase shadow-[0_10px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] transition-[transform,background-color] duration-150 active:translate-y-0.5 sm:h-12 sm:w-auto sm:min-w-[205px] sm:gap-2 sm:rounded-[12px] sm:bg-orange sm:bg-none sm:px-6 sm:font-sans sm:text-[14px] sm:font-bold sm:tracking-[0.06em] sm:text-roast sm:shadow-[0_6px_18px_rgba(42,23,16,0.34)] hov:-translate-y-0.5 sm:hov:bg-cream"
            >
              <span>Explore Menu</span>
              <ArrowRight className="size-4" aria-hidden />
            </a>

            <Link
              to="/contact"
              className="round inline-flex h-[48px] w-full shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#F0E1D2]/85 bg-[#2A1306]/75 px-7 font-['Montserrat',var(--font-sans)] text-[13.5px] font-medium tracking-[0.16em] text-[#FAF0E6] uppercase shadow-[0_8px_20px_rgba(0,0,0,0.4)] backdrop-blur-sm transition-[transform,background-color] duration-150 active:translate-y-0.5 sm:h-12 sm:w-auto sm:min-w-[205px] sm:rounded-[12px] sm:border-0 sm:bg-cream sm:px-6 sm:font-sans sm:text-[14px] sm:font-bold sm:tracking-[0.06em] sm:text-roast sm:shadow-[0_6px_18px_rgba(42,23,16,0.34)] sm:backdrop-blur-none hov:bg-[#3A1C0A]/85 sm:hov:bg-sand"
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
