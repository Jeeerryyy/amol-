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
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-[520px] rounded-[var(--radius-lg)] border-2 border-roast bg-cream p-4 text-roast shadow-[var(--shadow-hard)] sm:left-auto sm:p-5"
    >
      <p className="condensed text-[15px] text-orange-text">{banner.heading}</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
        {banner.description}{' '}
        <Link to={LEGAL_CONFIG.ROUTES.privacy} className="font-bold text-roast underline hover:text-orange-text">
          {banner.privacyLabel}
        </Link>
        .
      </p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => handleChoice('essential_only')}
          className="condensed rounded-[var(--radius-sm)] border-2 border-roast bg-white px-3.5 py-1.5 text-[13px] text-roast transition-colors hov:bg-sand"
        >
          {banner.declineLabel}
        </button>
        <button
          type="button"
          onClick={() => handleChoice('accepted')}
          className="condensed rounded-[var(--radius-sm)] border-2 border-roast bg-orange px-4 py-1.5 text-[13px] text-roast transition-colors hov:bg-cream"
        >
          {banner.acceptLabel}
        </button>
      </div>
    </aside>
  );
};

export default CookieBanner;
