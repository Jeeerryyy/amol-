import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { siteConfig } from '../../siteConfig';
import { ArrowRight } from 'lucide-react';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const Hero: React.FC = () => {
  const { hero } = siteConfig;
  const heroRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion || typeof window === 'undefined') return;

      const heroEl = heroRef.current;
      const videoEl = videoRef.current;
      if (!heroEl) return;

      const scrubProxy = { progress: 0 };
      let pendingSeek: number | null = null;
      let isSeeking = false;

      const syncVideoFrame = (targetProgress: number) => {
        if (!videoEl || !Number.isFinite(videoEl.duration) || videoEl.duration <= 0) return;
        const clampedTime = gsap.utils.clamp(
          0.02,
          Math.max(0.05, videoEl.duration - 0.05),
          targetProgress * videoEl.duration
        );
        if (Math.abs(videoEl.currentTime - clampedTime) < 0.025) return;

        if (videoEl.seeking || isSeeking) {
          pendingSeek = clampedTime;
          return;
        }
        isSeeking = true;
        videoEl.currentTime = clampedTime;
      };

      const onVideoSeeked = () => {
        isSeeking = false;
        if (pendingSeek !== null && videoEl) {
          const nextTime = pendingSeek;
          pendingSeek = null;
          if (Math.abs(videoEl.currentTime - nextTime) >= 0.025) {
            isSeeking = true;
            videoEl.currentTime = nextTime;
          }
        }
      };

      const onLoadedMetadata = () => {
        if (videoEl) {
          videoEl.pause();
          syncVideoFrame(scrubProxy.progress);
        }
        ScrollTrigger.refresh();
      };

      if (videoEl) {
        videoEl.addEventListener('seeked', onVideoSeeked);
        videoEl.addEventListener('loadedmetadata', onLoadedMetadata);
        if (videoEl.readyState >= 1) {
          videoEl.pause();
          syncVideoFrame(0);
        }
      }

      // Crisp GPU transform entrance while preserving immediate opacity: 1 LCP paint
      gsap.from('.hero-title-line, .hero-col-right > *', {
        y: 14,
        duration: 0.6,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform',
      });

      const mm = gsap.matchMedia();
      const getNavOffset = () => {
        const nav = document.querySelector('.site-navbar');
        return Math.round(nav ? nav.getBoundingClientRect().height : 65);
      };

      mm.add(
        {
          isDesktop: '(min-width: 769px)',
          isMobile: '(max-width: 768px)',
        },
        (context) => {
          const { isMobile } = context.conditions as { isDesktop: boolean; isMobile: boolean };

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: heroEl,
              start: () => `top ${getNavOffset()}px`,
              end: isMobile ? '+=540' : '+=880',
              pin: true,
              pinSpacing: true,
              anticipatePin: 1,
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          });

          // Scrub feast video frames smoothly in sync with scroll progress
          tl.to(
            scrubProxy,
            {
              progress: 1,
              duration: 1,
              ease: 'none',
              onUpdate: () => syncVideoFrame(scrubProxy.progress),
            },
            0
          );

          // Stage scales subtly into focal center as the copper lids lift open
          tl.to(
            '.hero-media-stage',
            {
              y: isMobile ? -10 : -26,
              scale: isMobile ? 1.03 : 1.055,
              duration: 0.65,
              ease: 'power1.out',
            },
            0
          );

          tl.to(
            '.hero-col-left',
            {
              y: isMobile ? -12 : -24,
              duration: 0.65,
              ease: 'power1.out',
            },
            0
          );

          tl.to(
            '.hero-col-right',
            {
              y: isMobile ? -8 : -16,
              duration: 0.65,
              ease: 'power1.out',
            },
            0
          );

          // Fade copy subtly at tail of pin so viewer glides cleanly into Signature Delicacies
          tl.to(
            '.hero-col-left, .hero-col-right',
            {
              opacity: 0.14,
              y: isMobile ? -24 : -42,
              duration: 0.35,
              ease: 'power2.in',
            },
            0.65
          );
        }
      );

      return () => {
        mm.revert();
        if (videoEl) {
          videoEl.removeEventListener('seeked', onVideoSeeked);
          videoEl.removeEventListener('loadedmetadata', onLoadedMetadata);
        }
      };
    },
    { scope: heroRef, dependencies: [prefersReducedMotion], revertOnUpdate: true }
  );

  return (
    <section ref={heroRef} className="hero-section" id="hero">
      <div className="hero-content-wrapper">
        <div className="container hero-container">
          <div className="hero-col hero-col-left">
            <h1 className="hero-title">
              <span className="hero-title-line">{hero.heading.line1}</span>
              <span className="hero-title-line text-orange">{hero.heading.line2}</span>
              <span className="hero-title-line">{hero.heading.line3}</span>
            </h1>
          </div>

          <div className="hero-col hero-col-right">
            <h2 className="hero-right-heading">
              {hero.rightHeadingLines.map((line, i) => (
                <span key={i} className="hero-right-line">
                  {line}
                </span>
              ))}
            </h2>

            <p className="hero-heritage">{hero.rightHeritage}</p>

            <a href={hero.exploreMenuButton.href} className="hero-explore-btn">
              <span>{hero.exploreMenuButton.text}</span>
              <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="hero-media-stage" aria-hidden="true">
        {prefersReducedMotion ? (
          <img
            src="/images/hero-feast-poster.webp"
            alt=""
            className="hero-media-visual"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
          />
        ) : (
          <video
            ref={videoRef}
            className="hero-media-visual"
            src="/hero-feast.mp4"
            poster="/images/hero-feast-poster.webp"
            muted
            playsInline
            preload="auto"
          />
        )}
      </div>
    </section>
  );
};

export default Hero;
