import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu as MenuIcon, Phone, Star, UtensilsCrossed, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeNavExplore } from '../../../websiteContent.config.js';
import { siteConfig } from '../../siteConfig';
import { cx, useFocusTrap, useReducedMotion } from '../../lib/hooks';
import { PublicSitePayload, usePublicSiteData } from '../../lib/publicSite';
import { IconButton } from '../ui/Button';
import { Logo, PureVegBadge } from '../ui/Display';
import { SmartImage } from '../ui/SmartImage';

interface NavbarProps {
  activePage?: 'home' | 'about' | 'contact' | 'gallery' | 'faq' | 'review';
  isAboutPage?: boolean;
}

const OVERLAY_LINKS: Array<{ to: string; label: string; external: boolean; newTab?: boolean }> = [
  { to: '/', label: 'Home', external: false },
  { to: '/menu/', label: 'Full Menu (280+)', external: true },
  { to: '/about', label: 'About Us', external: false },
  { to: '/gallery', label: 'Gallery', external: false },
  { to: '/contact', label: 'Contact & Call', external: false },
  { to: '/review', label: 'Write a Review', external: true, newTab: true },
  { to: '/faq', label: 'FAQ', external: false },
];

const DESKTOP_NAV_LINKS = [
  { to: '/', key: 'home', label: 'Home' },
  { to: '/about', key: 'about', label: 'About' },
  { to: '/gallery', key: 'gallery', label: 'Gallery' },
  { to: '/contact', key: 'contact', label: 'Contact' },
  { to: '/faq', key: 'faq', label: 'FAQ' },
];

export function Navbar({ activePage = 'home', isAboutPage }: NavbarProps) {
  const current = isAboutPage ? 'about' : activePage;
  const [menuOpen, setMenuOpen] = useState(false);
  const sitePayload = usePublicSiteData();

  return (
    <>
      <header
        id="site-navbar"
        className="site-navbar fixed inset-x-0 top-0 z-50 border-b border-latte bg-cream/90 text-roast backdrop-blur-md backdrop-saturate-150"
      >
        <div className="container-page flex h-14 items-center justify-between gap-3 sm:h-[64px] sm:gap-4">
          {/* Left Corner: Official Amol Logo + Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5"
            aria-label="Amol Veg Resto Home"
          >
            <img
              src="/logo-96.webp"
              alt="Amol Veg Resto Logo"
              width={44}
              height={44}
              decoding="async"
              className="round size-10 rounded-full object-contain sm:size-11"
            />
            <span className="navbar-brand-text inline-flex items-center leading-none">
              <span className="navbar-title font-display text-[19px] font-semibold tracking-[-0.015em] text-roast whitespace-nowrap sm:text-[23px]">
                Amol Veg Resto
              </span>
            </span>
          </Link>

          {/* Center Desktop Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {DESKTOP_NAV_LINKS.map((item) => {
              const isActive = current === item.key;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={cx(
                    'text-[14px] font-medium tracking-[0.01em] transition-colors',
                    isActive
                      ? 'font-semibold text-maroon underline decoration-brand-orange decoration-2 underline-offset-8'
                      : 'text-roast/80 hov:text-maroon'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Slim Pill Menu Shortcut + Explore Overlay Trigger */}
          <div className="flex shrink-0 items-center gap-2.5">
            <a
              href="/menu/"
              className="on-ink round inline-flex h-9 items-center gap-1.5 rounded-full border border-maroon bg-maroon px-4 text-[13px] font-medium text-on-ink shadow-[var(--shadow-xs)] transition-[transform,background-color] duration-[120ms] ease-[var(--ease-out)] hov:bg-maroon-hover prs:scale-[0.97] prs:duration-[80ms] sm:px-4.5"
            >
              <UtensilsCrossed className="size-3.5" aria-hidden />
              <span>Menu</span>
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className={cx(
                'round inline-flex h-9 items-center gap-1.5 rounded-full border border-latte bg-white px-3.5 text-[13px] font-medium text-roast shadow-[var(--shadow-xs)] transition-[transform,background-color,border-color] duration-[120ms] ease-[var(--ease-out)] hov:border-stone hov:bg-sand prs:scale-[0.97] prs:duration-[80ms] sm:px-4',
                current !== 'home' && 'border-stone'
              )}
            >
              <MenuIcon className="size-3.5 text-maroon" aria-hidden />
              <span className="hidden sm:inline">Explore</span>
            </button>
          </div>
        </div>
      </header>

      <MenuOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        activePage={current}
        sitePayload={sitePayload}
      />
    </>
  );
}

function MenuOverlay({
  open,
  onClose,
  activePage,
  sitePayload,
}: {
  open: boolean;
  onClose: () => void;
  activePage: string;
  sitePayload: PublicSitePayload | null;
}) {
  const reduced = useReducedMotion();
  const overlayRef = useRef<HTMLDivElement>(null);
  useFocusTrap(overlayRef, open, onClose);
  const navExplore = normalizeNavExplore(sitePayload?.content?.nav_explore);
  const telDigits = navExplore.phone.replace(/[^\d+]/g, '');
  const telHref = telDigits ? `tel:${telDigits}` : siteConfig.navbar.callAction.tel;
  const buttonLink = (navExplore.buttonLink || '/menu/').trim();
  const isSpaRoute =
    buttonLink.startsWith('/') && !buttonLink.startsWith('//') && !buttonLink.startsWith('/menu');
  const openingHours = sitePayload?.content?.footer?.opening_hours?.trim();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          tabIndex={-1}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.01 } }
              : { opacity: 0, y: -8, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }
          }
          style={{ willChange: 'transform, opacity' }}
          className="on-ink pattern-food-dark fixed inset-0 z-[80] flex flex-col overflow-y-auto overscroll-contain bg-maroon text-cream"
        >
          {/* Overlay Top Bar */}
          <div className="container-page relative z-10 flex items-center justify-between py-5 sm:py-6">
            <Link to="/" onClick={onClose} aria-label="Amol Veg Resto Home">
              <Logo size="lg" tone="light" />
            </Link>

            <IconButton tone="cream" size="md" data-autofocus aria-label="Close navigation menu" onClick={onClose}>
              <X aria-hidden />
            </IconButton>
          </div>

          {/* Main Grid: Navigation Links + Pure Veg Spotlight Card */}
          <div className="container-page relative z-10 my-auto grid gap-8 py-4 sm:gap-10 sm:py-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <nav aria-label="Primary pages">
              <ul className="flex flex-col gap-3">
                {OVERLAY_LINKS.map((item) => {
                  const isCurrent =
                    (item.to === '/' && activePage === 'home') ||
                    item.to === `/${activePage}`;
                  const itemClass = cx(
                    'display group inline-flex items-center gap-3 text-[clamp(30px,5vw,52px)] leading-[1.06] transition-[transform,color] duration-[120ms] ease-[var(--ease-out)] hov:translate-x-2 prs:scale-[0.97] prs:duration-[80ms]',
                    isCurrent
                      ? 'text-cream underline decoration-cream/85 decoration-2 underline-offset-8'
                      : 'text-cream hov:text-on-ink-muted'
                  );

                  return (
                    <li key={item.to}>
                      {item.external ? (
                        <a
                          href={item.to}
                          target={item.newTab ? '_blank' : undefined}
                          rel={item.newTab ? 'noopener noreferrer' : undefined}
                          className={itemClass}
                          onClick={onClose}
                        >
                          <span>{item.label}</span>
                          <ArrowRight className="size-6 opacity-60 transition-transform group-hover:translate-x-1 group-hover:opacity-100" aria-hidden />
                        </a>
                      ) : (
                        <Link to={item.to} className={itemClass} onClick={onClose}>
                          <span>{item.label}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Right Card: 100% Pure Veg Kitchen Spotlight */}
            <div
              id="nav-explore-spotlight"
              className="rounded-[var(--radius-lg)] border border-latte/25 bg-cream p-5 text-roast shadow-[var(--shadow-float)] sm:p-7"
            >
              {(navExplore.badgeLeft.trim() || navExplore.badgeRight.trim()) && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {navExplore.badgeLeft.trim() && (
                    <PureVegBadge label={navExplore.badgeLeft.trim()} />
                  )}
                  {navExplore.badgeRight.trim() && (
                    <span className="eyebrow inline-flex items-center gap-1.5 text-maroon">
                      <Star className="size-3.5 fill-maroon text-maroon" aria-hidden />
                      {navExplore.badgeRight.trim()}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4 overflow-hidden rounded-[var(--radius-md)] border border-latte bg-sand">
                <SmartImage
                  src={navExplore.image_url || navExplore.fallbackImageUrl}
                  fallbackSrc={navExplore.fallbackImageUrl || '/images/hero-dish-card.jpg'}
                  alt={navExplore.alt_text || navExplore.heading || 'Amol Veg Resto'}
                  loading="eager"
                  optimizeWidth={720}
                  containerClassName="aspect-[16/10] w-full"
                  className="size-full object-cover"
                />
              </div>

              <h3 className="display mt-4 text-[26px] text-roast sm:text-[28px]">
                {navExplore.heading}
              </h3>
              {navExplore.address.trim() && (
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
                  {navExplore.address}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {isSpaRoute ? (
                  <Link
                    to={buttonLink}
                    onClick={onClose}
                    className="on-ink round inline-flex h-11 items-center gap-2 rounded-full border border-maroon bg-maroon px-5 text-[14px] font-medium text-on-ink shadow-[var(--shadow-card)] transition-[transform,background-color] duration-[120ms] ease-[var(--ease-out)] hov:bg-maroon-hover prs:scale-[0.97] prs:duration-[80ms]"
                  >
                    <span>{navExplore.buttonText}</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                ) : (
                  <a
                    href={buttonLink}
                    onClick={onClose}
                    className="on-ink round inline-flex h-11 items-center gap-2 rounded-full border border-maroon bg-maroon px-5 text-[14px] font-medium text-on-ink shadow-[var(--shadow-card)] transition-[transform,background-color] duration-[120ms] ease-[var(--ease-out)] hov:bg-maroon-hover prs:scale-[0.97] prs:duration-[80ms]"
                  >
                    <span>{navExplore.buttonText}</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </a>
                )}
                {navExplore.phone.trim() && (
                  <a
                    href={telHref}
                    className="round inline-flex h-11 items-center gap-2 rounded-full border border-latte bg-white px-5 text-[14px] font-medium text-roast transition-[transform,background-color] duration-[120ms] ease-[var(--ease-out)] hov:bg-sand prs:scale-[0.97] prs:duration-[80ms]"
                  >
                    <Phone className="size-4 text-maroon" aria-hidden />
                    <span>{navExplore.phone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="container-page relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-cream/15 py-4 text-[12.5px] font-medium text-on-ink-muted">
            <span>{openingHours ? `Open Daily: ${openingHours}` : 'Open Daily: 11:00 AM – 11:30 PM'}</span>
            <span>Amol Veg Resto · Solapur, Maharashtra</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Navbar;
