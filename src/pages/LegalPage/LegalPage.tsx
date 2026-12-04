import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { apiUrl } from '../../utils/api';
import { useDocumentTitle } from '../../lib/hooks';
import { ButtonLink } from '../../components/ui/Button';
import { PageHero } from '../../components/ui/Display';

interface LegalPageProps {
  slug: 'privacy-policy' | 'terms-and-conditions';
}

export const LegalPage: React.FC<LegalPageProps> = ({ slug }) => {
  const defaultTitle = slug === 'privacy-policy' ? 'Privacy Policy' : 'Terms & Conditions';
  useDocumentTitle(defaultTitle);

  const [data, setData] = useState<{
    title: string;
    content_html: string;
    updated_at?: string;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    fetch(apiUrl(`/api/public/legal/${slug}`))
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => {
        if (slug === 'privacy-policy') {
          setData({
            title: 'Privacy Policy',
            content_html: `
              <h2>Privacy Policy</h2>
              <p>Last updated: November 2026</p>
              <p>Amol Veg Resto ("we", "our", or "us") values your privacy. This policy outlines how information is handled when you browse our website, view our digital menu, or share reviews.</p>
              <h3>Information We Collect</h3>
              <p>We do not collect personal identifiers from website visitors unless voluntarily provided through our contact inquiry form. When accessing our digital menu via QR codes, anonymous device and browser type may be logged for service analytics.</p>
              <h3>Third-Party Services</h3>
              <p>Our review system enables visitors to post ratings directly to Google Reviews. We do not store your private Google credentials or review contents on our servers.</p>
            `,
          });
        } else {
          setData({
            title: 'Terms and Conditions',
            content_html: `
              <h2>Terms and Conditions</h2>
              <p>Last updated: November 2026</p>
              <p>Welcome to Amol Veg Resto. By accessing our website, viewing our digital menus, or dining with us, you agree to comply with and be bound by the following terms.</p>
              <h3>Menu Pricing and Availability</h3>
              <p>Dishes, prices, and special offers listed on our digital menus are subject to daily kitchen availability and seasonal ingredient changes. Taxes are applicable as per local regulations.</p>
              <h3>Restaurant Hygiene & Dining</h3>
              <p>We take pride in maintaining 100% pure vegetarian preparation standards. Please inform our service team in advance regarding any special dietary or Jain requirements.</p>
            `,
          });
        }
        setLoading(false);
      });
  }, [slug]);

  return (
    <div id="legal-page" className="bg-cream text-roast">
      <PageHero
        title={data?.title || defaultTitle}
        body="Transparency and guest trust across our Solapur restaurant and digital services."
        action={
          <ButtonLink to="/" variant="primary" size="sm" icon={<ArrowLeft aria-hidden />}>
            Back to Home
          </ButtonLink>
        }
      />

      <section className="container-page py-14">
        <article className="mx-auto max-w-[820px] rounded-[var(--radius-xl)] border-2 border-roast bg-white p-6 shadow-[var(--shadow-hard)] sm:p-10">
          {data?.updated_at && (
            <p className="condensed mb-4 text-[14px] text-orange-text">
              Last Updated:{' '}
              {new Date(data.updated_at).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          )}

          {loading ? (
            <p className="py-8 text-center text-[15px] font-semibold text-muted">
              Loading document...
            </p>
          ) : (
            <div
              className="prose max-w-none space-y-4 text-[16px] leading-relaxed text-roast [&_h2]:display [&_h2]:mt-6 [&_h2]:text-[32px] [&_h3]:condensed [&_h3]:mt-5 [&_h3]:text-[22px] [&_h3]:text-orange-text [&_p]:text-muted"
              dangerouslySetInnerHTML={{ __html: data?.content_html || '' }}
            />
          )}
        </article>
      </section>
    </div>
  );
};

export default LegalPage;
