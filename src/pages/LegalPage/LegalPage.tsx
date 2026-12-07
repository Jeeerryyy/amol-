import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { apiUrl } from '../../utils/api';
import { sanitizeLegalHtml } from '../../utils/sanitize';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonLink } from '../../components/ui/Button';
import { PageHero } from '../../components/ui/Display';
import { SkeletonDocument } from '../../components/ui/Skeleton';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { fetchWithTimeout } from '../../utils/network';
import { LEGAL_CONFIG } from '../../../legal.config.js';

interface LegalPageProps {
  slug: 'privacy-policy' | 'terms-and-conditions';
}

interface LegalDocData {
  title: string;
  content_html: string;
  updated_at?: string;
}

export const LegalPage: React.FC<LegalPageProps> = ({ slug }) => {
  const defaultTitle = slug === 'privacy-policy' ? 'Privacy Policy' : 'Terms & Conditions';
  usePublicSite(slug, defaultTitle);

  const cacheKey = `legal_${slug}`;
  const [data, setData] = useState<LegalDocData | null>(() => readPublicCache<LegalDocData>(cacheKey));
  const [loading, setLoading] = useState<boolean>(() => !readPublicCache<LegalDocData>(cacheKey));

  useEffect(() => {
    window.scrollTo(0, 0);
    const cached = readPublicCache<LegalDocData>(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const controller = new AbortController();
    fetchWithTimeout(apiUrl(`/api/public/legal/${slug}`), { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then((json: LegalDocData) => {
        setData(json);
        writePublicCache(cacheKey, json);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        const fallback = LEGAL_CONFIG.PAGES[slug];
        setData((prev) =>
          prev || {
            title: fallback.title,
            content_html: fallback.contentHtml,
          }
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [slug, cacheKey]);

  return (
    <div id="legal-page" className="bg-cream text-roast">
      <PageHero
        title={data?.title || defaultTitle}
        body="Transparency and guest trust across our Solapur restaurant and digital services."
        action={
          <ButtonLink to="/" variant="cream" size="sm" icon={<ArrowLeft aria-hidden />}>
            Back to Home
          </ButtonLink>
        }
      />

      <section className="container-page py-14">
        <article className="mx-auto max-w-[820px] rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-card)] sm:p-10">
          {data?.updated_at && (
            <p className="eyebrow mb-4 text-brand-orange-ink">
              Last Updated:{' '}
              {new Date(data.updated_at).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          )}

          {loading ? (
            <SkeletonDocument />
          ) : (
            <div
              className="prose max-w-none space-y-4 text-[16px] leading-relaxed text-roast [&_h2]:display [&_h2]:mt-6 [&_h2]:text-[30px] [&_h3]:font-serif [&_h3]:mt-5 [&_h3]:text-[22px] [&_h3]:font-semibold [&_h3]:text-maroon [&_p]:text-muted"
              dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(data?.content_html || '') }}
            />
          )}
        </article>
      </section>
    </div>
  );
};

export default LegalPage;
