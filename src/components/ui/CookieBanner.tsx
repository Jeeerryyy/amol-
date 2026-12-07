import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../../legal.config.js';
import { setConsent, useConsent } from '../../lib/consent';

/**
 * Renders the cookie consent banner when optional telemetry is enabled
 * and visitor choice has not yet been recorded.
 */
export const CookieBanner: React.FC = () => {
  const consent = useConsent();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !LEGAL_CONFIG.ANALYTICS.enabled || consent !== null) {
    return null;
  }

  const handleChoice = (choice: 'accepted' | 'essential_only') => {
    setConsent(choice);
  };

  const { banner } = LEGAL_CONFIG.ANALYTICS;

  return (
    <aside
      role="region"
      aria-label={banner.heading}
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-[520px] rounded-[var(--radius-card)] border border-latte bg-white p-5 text-roast shadow-[var(--shadow-float)] sm:left-auto"
    >
      <p className="eyebrow text-brand-orange-ink">{banner.heading}</p>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
        {banner.description}{' '}
        <Link to={LEGAL_CONFIG.ROUTES.privacy} className="font-semibold text-maroon underline hover:text-brand-orange-ink">
          {banner.privacyLabel}
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => handleChoice('essential_only')}
          className="round rounded-full border border-latte bg-cream px-4 py-1.5 text-[13px] font-medium text-roast transition-colors hov:bg-sand"
        >
          {banner.declineLabel}
        </button>
        <button
          type="button"
          onClick={() => handleChoice('accepted')}
          className="round on-ink rounded-full border border-maroon bg-maroon px-4 py-1.5 text-[13px] font-medium text-on-ink transition-colors hov:bg-maroon-hover"
        >
          {banner.acceptLabel}
        </button>
      </div>
    </aside>
  );
};

export default CookieBanner;
