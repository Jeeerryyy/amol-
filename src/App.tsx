import React, { useState, useEffect, Suspense } from 'react';
import { Navbar } from './components/Navbar/Navbar';
import { Hero } from './components/Hero/Hero';
import { PopularDishes } from './components/PopularDishes/PopularDishes';
import { AboutSection } from './components/About/AboutSection';
import { GallerySection } from './components/Gallery/GallerySection';
import { TestimonialsSection } from './components/Testimonials/TestimonialsSection';
import { Footer } from './components/Footer/Footer';
import './styles/tokens.css';

// Code-split subpages and admin app with React.lazy for optimized bundle size & faster LCP
const AdminApp = React.lazy(() => import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })));
const ReviewPage = React.lazy(() => import('./pages/ReviewPage/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const LegalPage = React.lazy(() => import('./pages/LegalPage/LegalPage').then((m) => ({ default: m.LegalPage })));
const AboutPage = React.lazy(() => import('./pages/AboutPage/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = React.lazy(() => import('./pages/ContactPage/ContactPage').then((m) => ({ default: m.ContactPage })));
const GalleryPage = React.lazy(() => import('./pages/GalleryPage/GalleryPage').then((m) => ({ default: m.GalleryPage })));
const FaqPage = React.lazy(() => import('./pages/FaqPage/FaqPage').then((m) => ({ default: m.FaqPage })));

const FallbackLoader: React.FC<{ fullScreen?: boolean }> = ({ fullScreen = false }) => (
  <div
    style={{
      minHeight: fullScreen ? '100vh' : '60vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#FAF2E7',
    }}
  >
    <div
      style={{
        width: 36,
        height: 36,
        border: '3px solid #E5D6C5',
        borderTopColor: '#C84B14',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }}
    />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

function resolveRoute(
  rawHash: string,
  pathname: string
):
  | 'home'
  | 'about'
  | 'contact'
  | 'gallery'
  | 'faq'
  | 'review'
  | 'privacy-policy'
  | 'terms-and-conditions'
  | 'admin' {
  const cleanHash = (rawHash || '').trim();
  if (cleanHash && cleanHash !== '#') {
    if (cleanHash === '#/' || cleanHash === '#home') return 'home';
    if (cleanHash.startsWith('#/admin') || cleanHash.startsWith('#admin')) return 'admin';
    if (cleanHash === '#/review' || cleanHash === '#review') return 'review';
    if (
      cleanHash === '#/privacy-policy' ||
      cleanHash === '#/privacy' ||
      cleanHash === '#privacy'
    ) {
      return 'privacy-policy';
    }
    if (
      cleanHash === '#/terms-and-conditions' ||
      cleanHash === '#/terms' ||
      cleanHash === '#terms'
    ) {
      return 'terms-and-conditions';
    }
    if (cleanHash === '#/about' || cleanHash === '#about-page') return 'about';
    if (cleanHash === '#/contact' || cleanHash === '#contact-page') return 'contact';
    if (
      cleanHash === '#/gallery' ||
      cleanHash === '#gallery' ||
      cleanHash === '#gallery-page'
    ) {
      return 'gallery';
    }
    if (cleanHash === '#/faq' || cleanHash === '#faq' || cleanHash === '#faq-page') {
      return 'faq';
    }
  }

  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) return 'admin';
  if (cleanPath === '/review' || cleanPath.startsWith('/review/')) return 'review';
  if (cleanPath === '/privacy-policy') return 'privacy-policy';
  if (cleanPath === '/terms-and-conditions') return 'terms-and-conditions';
  if (cleanPath === '/about') return 'about';
  if (cleanPath === '/contact') return 'contact';
  if (cleanPath === '/gallery') return 'gallery';
  if (cleanPath === '/faq') return 'faq';
  return 'home';
}

export const App: React.FC = () => {
  const [currentHash, setCurrentHash] = useState<string>(() => {
    return window.location.hash || '';
  });

  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname;
  });

  useEffect(() => {
    if (window.location.hash === '#/menu' || window.location.hash === '#menu') {
      window.location.href = '/menu/';
    }
  }, []);

  useEffect(() => {
    const handleRouteChange = () => {
      const hash = window.location.hash || '';
      if (hash === '#/menu' || hash === '#menu') {
        window.location.href = '/menu/';
        return;
      }
      setCurrentHash(hash);
      setCurrentPath(window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  const route = resolveRoute(currentHash, currentPath);

  if (route === 'admin') {
    return (
      <Suspense fallback={<FallbackLoader fullScreen />}>
        <AdminApp />
      </Suspense>
    );
  }

  if (route === 'review') {
    return (
      <Suspense fallback={<FallbackLoader fullScreen />}>
        <ReviewPage />
      </Suspense>
    );
  }

  if (route === 'privacy-policy') {
    return (
      <Suspense fallback={<FallbackLoader fullScreen />}>
        <LegalPage slug="privacy-policy" />
      </Suspense>
    );
  }

  if (route === 'terms-and-conditions') {
    return (
      <Suspense fallback={<FallbackLoader fullScreen />}>
        <LegalPage slug="terms-and-conditions" />
      </Suspense>
    );
  }

  const isAboutPage = route === 'about';
  const isContactPage = route === 'contact';
  const isGalleryPage = route === 'gallery';
  const isFaqPage = route === 'faq';

  const activePage: 'home' | 'about' | 'contact' | 'gallery' | 'faq' =
    isAboutPage || isContactPage || isGalleryPage || isFaqPage ? route : 'home';

  return (
    <div className="landing-page-root paper-bg">
      {/* 1. Sticky Navigation Bar */}
      <Navbar activePage={activePage} />

      <main>
        {isAboutPage ? (
          <Suspense fallback={<FallbackLoader />}>
            <AboutPage />
          </Suspense>
        ) : isContactPage ? (
          <Suspense fallback={<FallbackLoader />}>
            <ContactPage />
          </Suspense>
        ) : isGalleryPage ? (
          <Suspense fallback={<FallbackLoader />}>
            <GalleryPage />
          </Suspense>
        ) : isFaqPage ? (
          <Suspense fallback={<FallbackLoader />}>
            <FaqPage />
          </Suspense>
        ) : (
          <>
            {/* 2. Hero Section */}
            <Hero />

            {/* 3. Our Popular Dishes Section */}
            <PopularDishes />

            {/* 4. About / Our Story Section */}
            <AboutSection />

            {/* 5. Gallery Preview Section */}
            <GallerySection />

            {/* 6. What Our Guests Say Section */}
            <TestimonialsSection />
          </>
        )}
      </main>

      {/* 8. Footer & Bottom Bar */}
      <Footer />
    </div>
  );
};

export default App;
