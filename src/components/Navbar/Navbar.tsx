import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Menu as MenuIcon, Phone, Star, UtensilsCrossed, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../siteConfig';
import { cx, useReducedMotion } from '../../lib/hooks';
import { IconButton } from '../ui/Button';
import { Logo, PureVegBadge } from '../ui/Display';

interface NavbarProps {
  activePage?: 'home' | 'about' | 'contact' | 'gallery' | 'faq' | 'review';
  isAboutPage?: boolean;
}

const OVERLAY_LINKS: Array<{ to: string; label: string; external: boolean; newTab?: boolean }> = [
  { to: '/', label: 'Home', external: false },
  { to: '/menu/', label: 'Full Menu (280+)', external: true },
  { to: '/about', label: 'About Us', external: false },
  { to: '/gallery', label: 'Gallery', external: false },
  { to: '/contact', label: 'Contact & Reserve', external: false },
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

  return (
    <>
      <header
        id="site-navbar"
        className="site-navbar fixed inset-x-0 top-0 z-50 border-b border-roast/12 bg-white/75 text-roast backdrop-blur-md backdrop-saturate-150"
      >
        <div className="container-page flex h-14 items-center justify-between gap-3 sm:h-[60px] sm:gap-4">
          {/* Left Corner: Larger Official Amol Logo + "amol veg resto" Name (no hover effects) */}
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5"
            aria-label="Amol Veg Resto Home"
          >
            <img
              src="/logo-96.webp"
              alt="Amol Veg Resto Logo"
              width={48}
              height={48}
              decoding="async"
              className="round size-11 rounded-full object-contain sm:size-12"
            />
            <span className="navbar-brand-text inline-flex items-center leading-none">
              <span className="navbar-title font-display text-[16px] font-extrabold tracking-[-0.03em] text-roast lowercase whitespace-nowrap sm:text-[21px]">
                Amol Veg Resto
              </span>
            </span>
          </Link>

          {/* Center Desktop Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {DESKTOP_NAV_LINKS.map((item) => {
              const isActive = current === item.key;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={cx(
                    'condensed text-[15px] tracking-[0.04em] transition-colors',
                    isActive
                      ? 'text-orange-text underline decoration-2 underline-offset-4'
                      : 'text-roast hov:text-orange-text'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Slim Menu Shortcut + Mobile/All Explore Curtain Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <a
              href="/menu/"
              className="condensed round inline-flex h-8 items-center gap-1.5 rounded-full border border-roast bg-orange px-3.5 text-[13px] text-roast transition-colors hov:bg-cream sm:px-4"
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
                'condensed on-ink round inline-flex h-8 items-center gap-1.5 rounded-full border border-roast bg-roast px-3 text-[13px] text-cream transition-colors hov:bg-espresso sm:px-3.5',
                current !== 'home' && 'border-orange'
              )}
            >
              <MenuIcon className="size-3.5 text-orange" aria-hidden />
              <span className="hidden sm:inline">Explore</span>
            </button>
          </div>
        </div>
      </header>

      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} activePage={current} />
    </>
  );
}

function MenuOverlay({
  open,
  onClose,
  activePage,
}: {
  open: boolean;
  onClose: () => void;
  activePage: string;
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          style={{ willChange: 'transform, opacity' }}
          className="fixed inset-0 z-[80] flex flex-col overflow-y-auto overscroll-contain bg-orange text-roast"
        >
          <div className="doodles pointer-events-none fixed inset-0 z-0 opacity-85" aria-hidden="true" />

          {/* Overlay Top Bar */}
          <div className="container-page relative z-10 flex items-center justify-between py-5 sm:py-6">
            <Link to="/" onClick={onClose} aria-label="Amol Veg Resto Home">
              <Logo size="lg" tone="dark" />
            </Link>

            <IconButton tone="roast" size="md" aria-label="Close navigation menu" onClick={onClose}>
              <X aria-hidden />
            </IconButton>
          </div>

          {/* Main Grid: Navigation Links + Pure Veg Spotlight Card */}
          <div className="container-page relative z-10 my-auto grid gap-8 py-4 sm:gap-10 sm:py-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <nav aria-label="Primary pages">
              <ul className="flex flex-col gap-2">
                {OVERLAY_LINKS.map((item) => {
                  const isCurrent =
                    (item.to === '/' && activePage === 'home') ||
                    item.to === `/${activePage}`;
                  const itemClass = cx(
                    'display group inline-flex items-center gap-3 text-[clamp(30px,5.2vw,58px)] leading-[0.98] transition-transform duration-150 hov:translate-x-2',
                    isCurrent ? 'hero-poster-word' : 'text-roast hov:text-cream'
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
                          <ArrowRight className="size-7 opacity-60 transition-transform group-hover:translate-x-1 group-hover:opacity-100" aria-hidden />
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
            <div className="rounded-[var(--radius-xl)] border-2 border-roast bg-cream p-5 shadow-[var(--shadow-hard-lg)] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <PureVegBadge label="100% Pure Vegetarian · Since 1990" />
                <span className="condensed inline-flex items-center gap-1 text-[13px] text-orange-text">
                  <Star className="size-3.5 fill-[#F5B31B] text-roast" aria-hidden />
                  Solapur Favourite
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-[var(--radius-md)] border-2 border-roast bg-sand">
                <img
                  src="/images/hero-dish-card.jpg"
                  alt="Steaming Pure Vegetarian Paneer Gravy and Tandoor Roti at Amol Veg Resto"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>

              <h3 className="display mt-4 text-[26px] text-roast sm:text-[28px]">
                Sakhar Peth&apos;s Family Table
              </h3>
              <p className="mt-1.5 text-[15px] leading-relaxed font-medium text-muted">
                {siteConfig.footer.visitUs.address}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="/menu/"
                  className="condensed inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border-2 border-roast bg-orange px-5 text-[15px] text-roast shadow-[var(--shadow-hard-sm)] transition-transform hov:-translate-y-0.5 sm:text-[16px]"
                >
                  <span>Explore 280+ Menu</span>
                  <ArrowRight className="size-4" aria-hidden />
                </a>
                <a
                  href={siteConfig.navbar.callAction.tel}
                  className="condensed on-ink inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border-2 border-roast bg-roast px-5 text-[15px] text-cream transition-transform hov:-translate-y-0.5 sm:text-[16px]"
                >
                  <Phone className="size-4 text-orange" aria-hidden />
                  <span>{siteConfig.navbar.callAction.phone}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="container-page relative z-10 flex flex-wrap items-center justify-between gap-2 border-t-2 border-roast/15 py-4 text-[13px] font-bold">
            <span>Open Daily: 11:00 AM – 11:30 PM</span>
            <span>Amol Veg Resto · Solapur, Maharashtra</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Navbar;
