import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { FAQ_CATEGORIES, FAQ_DATA } from '../../components/FAQ/FAQ';
import { siteConfig } from '../../siteConfig';
import { usePublicSite } from '../../lib/publicSite';
import { buildFaqJsonLd, useJsonLd } from '../../lib/structuredData';
import { ButtonAnchor, ButtonLink } from '../../components/ui/Button';
import { Disclosure } from '../../components/ui/Cards';
import { PageHero } from '../../components/ui/Display';
import { Chip } from '../../components/ui/Form';

export function FaqPage() {
  const sitePayload = usePublicSite('faq', 'Frequently Asked Questions');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const faqJsonLd = useMemo(
    () =>
      buildFaqJsonLd(
        FAQ_DATA,
        typeof window !== 'undefined'
          ? `${window.location.origin}/faq`
          : 'https://amolvegresto.in/faq'
      ),
    []
  );
  useJsonLd('faq-page-jsonld', faqJsonLd);
  const liveContact = sitePayload?.content?.contact || {};
  const livePhone = liveContact.phone || siteConfig.navbar.callAction.phone;
  const liveMapsUrl = liveContact.maps_url || siteConfig.seo.googleMapsUrl;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const visibleFaqs =
    activeCategory === 'all'
      ? FAQ_DATA
      : FAQ_DATA.filter((item) => item.category === activeCategory);

  return (
    <div id="faq-page" className="bg-cream text-roast">
      <PageHero
        title="Frequently Asked Questions"
        body="Quick answers to common questions about Amol Veg Resto — kitchen timings, pure-veg standards, Jain prep, parking & party parcels."
      />

      <section className="container-page py-14">
        <div className="mx-auto max-w-[860px]">
          <div className="sr-only">
            <h2 className="faq-heading">Frequently Asked Questions</h2>
            <p className="faq-subtitle">Quick answers to common questions about Amol Veg Resto.</p>
          </div>

          <div
            role="toolbar"
            aria-label="Filter questions by topic"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            <Chip
              selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              count={FAQ_DATA.length}
            >
              All Topics
            </Chip>
            {FAQ_CATEGORIES.map((cat) => (
              <Chip
                key={cat.id}
                selected={activeCategory === cat.id}
                onClick={() => setActiveCategory(cat.id)}
                count={FAQ_DATA.filter((f) => f.category === cat.id).length}
              >
                {cat.label}
              </Chip>
            ))}
          </div>

          <div className="mt-10 rounded-[var(--radius-card)] border border-latte bg-white px-6 py-2 shadow-[var(--shadow-card)] sm:px-8">
            {visibleFaqs.map((item, idx) => (
              <Disclosure
                key={item.id}
                q={item.question}
                a={item.answer}
                defaultOpen={idx === 0}
              />
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[var(--radius-card)] border border-latte bg-white p-6 text-center shadow-[var(--shadow-card)] sm:flex-row sm:text-left">
            <div className="flex items-start gap-3.5">
              <span className="round inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-brand-orange/30 bg-brand-orange-soft text-maroon">
                <HelpCircle className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-serif text-[22px] font-semibold text-roast">Still Need Quick Help?</h3>
                <p className="text-[14px] font-normal text-muted">
                  Call us on {livePhone} for table bookings or takeaway parcels.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <ButtonLink to="/contact" variant="primary" size="sm" iconRight={<ArrowRight aria-hidden />}>
                Contact &amp; Call
              </ButtonLink>
              <ButtonAnchor href={liveMapsUrl} target="_blank" rel="noopener noreferrer" variant="cream" size="sm">
                Directions
              </ButtonAnchor>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default FaqPage;
