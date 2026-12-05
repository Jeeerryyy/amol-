import React, { Suspense, useEffect } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { MotionConfig } from 'motion/react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { Navbar } from './components/Navbar/Navbar';
import { Footer } from './components/Footer/Footer';
import { CookieBanner } from './components/ui/CookieBanner';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Overlay';
import { PageSuspenseFallback } from './components/ui/Skeleton';
import { useConsent } from './lib/consent';
import { HomePage } from './pages/Home/HomePage';

// Code-split subpages & admin portal cleanly
const AdminApp = React.lazy(() =>
  import('./admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);
const AboutPage = React.lazy(() =>
  import('./pages/AboutPage/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const GalleryPage = React.lazy(() =>
  import('./pages/GalleryPage/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const ReviewPage = React.lazy(() =>
  import('./pages/ReviewPage/ReviewPage').then((m) => ({ default: m.ReviewPage }))
);
const ContactPage = React.lazy(() =>
  import('./pages/ContactPage/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FaqPage = React.lazy(() =>
  import('./pages/FaqPage/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const LegalPage = React.lazy(() =>
  import('./pages/LegalPage/LegalPage').then((m) => ({ default: m.LegalPage }))
);

const HASH_TO_PATH: Record<string, string> = {
  '#/': '/',
  '#home': '/',
  '#/about': '/about',
  '#about-page': '/about',
  '#/contact': '/contact',
  '#contact-page': '/contact',
  '#/gallery': '/gallery',
  '#gallery': '/gallery',
  '#gallery-page': '/gallery',
  '#/faq': '/faq',
  '#faq': '/faq',
  '#faq-page': '/faq',
  '#/review': '/review',
  '#review': '/review',
  '#/privacy-policy': '/privacy-policy',
  '#/privacy': '/privacy-policy',
  '#privacy': '/privacy-policy',
  '#/terms-and-conditions': '/terms-and-conditions',
  '#/terms': '/terms-and-conditions',
  '#terms': '/terms-and-conditions',
  '#/admin': '/admin',
  '#admin': '/admin',
};

const FallbackLoader: React.FC = () => {
  const { pathname } = useLocation();
  return <PageSuspenseFallback isAdmin={pathname.startsWith('/admin')} />;
};

function RouteEffects() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const consent = useConsent();

  useEffect(() => {
    try {
      window.sessionStorage.removeItem('amol_chunk_reloaded');
    } catch {
      // Ignore storage access restrictions
    }
  }, [pathname]);

  // Redirect external static menu hash anchors seamlessly to /menu/
  useEffect(() => {
    const syncHash = () => {
      const h = (window.location.hash || '').trim();
      if (!h || h === '#') return;
      if (h === '#/menu' || h === '#menu') {
        window.location.href = '/menu/';
        return;
      }
      const mapped = HASH_TO_PATH[h];
      if (mapped && mapped !== window.location.pathname) {
        navigate(mapped, { replace: true });
      }
    };

    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [navigate]);

  useEffect(() => {
    if (pathname === '/menu' || pathname === '/menu/') {
      window.location.href = '/menu/';
      return;
    }
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  const isDeployedHost =
    typeof window !== 'undefined' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname);

  return isDeployedHost && consent === 'accepted' && !pathname.startsWith('/admin') ? (
    <SpeedInsights route={pathname} />
  ) : null;
}

function RouteErrorBoundary({ children }: { children: React.ReactNode }) {
  const { key } = useLocation();
  return <ErrorBoundary key={key}>{children}</ErrorBoundary>;
}

function getActivePage(pathname: string): 'home' | 'about' | 'contact' | 'gallery' | 'faq' | 'review' {
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/contact')) return 'contact';
  if (pathname.startsWith('/gallery')) return 'gallery';
  if (pathname.startsWith('/faq')) return 'faq';
  if (pathname.startsWith('/review')) return 'review';
  return 'home';
}

function PublicShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const activePage = getActivePage(pathname);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-roast">
      <a
        href="#main"
        className="condensed on-ink sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:rounded-[var(--radius-sm)] focus:bg-roast focus:px-4 focus:py-2 focus:text-cream"
      >
        Skip to content
      </a>
      <Navbar activePage={activePage} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <CookieBanner />
    </div>
  );
}

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <BrowserRouter>
          <RouteEffects />
          <RouteErrorBoundary>
            <Suspense fallback={<FallbackLoader />}>
              <Routes>
              {/* Fullscreen Admin Workbench (isolated from public header/footer) */}
              <Route path="/admin/*" element={<AdminApp />} />

              {/* Standalone Review Page (isolated from public header/footer) */}
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/review/" element={<ReviewPage />} />

              {/* Public Routes inside Stackd-style Navbar + Scallop Footer Shell */}
              <Route
                path="/"
                element={
                  <PublicShell>
                    <HomePage />
                  </PublicShell>
                }
              />
              <Route
                path="/about"
                element={
                  <PublicShell>
                    <AboutPage />
                  </PublicShell>
                }
              />
              <Route
                path="/gallery"
                element={
                  <PublicShell>
                    <GalleryPage />
                  </PublicShell>
                }
              />
              <Route
                path="/contact"
                element={
                  <PublicShell>
                    <ContactPage />
                  </PublicShell>
                }
              />
              <Route
                path="/faq"
                element={
                  <PublicShell>
                    <FaqPage />
                  </PublicShell>
                }
              />
              <Route
                path="/privacy-policy"
                element={
                  <PublicShell>
                    <LegalPage slug="privacy-policy" />
                  </PublicShell>
                }
              />
              <Route
                path="/terms-and-conditions"
                element={
                  <PublicShell>
                    <LegalPage slug="terms-and-conditions" />
                  </PublicShell>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </RouteErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </MotionConfig>
  );
};

export default App;
