import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, MessageCircle, Phone, Star, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../siteConfig';
import { LEGAL_CONFIG, getFssaiFooterText } from '../../../legal.config.js';
import { apiUrl } from '../../utils/api';
import { readPublicCache } from '../../lib/swrCache';
import type { PublicSitePayload } from '../../lib/publicSite';

export function Footer() {
  const { footer } = siteConfig;
  const [siteData, setSiteData] = useState<any>(() => readPublicCache<PublicSitePayload>('site')?.content ?? null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/public/site'), { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.content) setSiteData(data.content);
      })
      .catch(() => {
        // Keep static siteConfig fallbacks silently
      });
    return () => controller.abort();
  }, []);

  const contact = siteData?.contact || {};
  const footerContent = siteData?.footer || {};

  const address = contact.address || footer.visitUs.address;
  const hours = footerContent.opening_hours || footer.visitUs.hours;
  const phone = contact.phone || footer.visitUs.phone;
  const altPhone = contact.alternate_phone || '';
  const contactEmail = contact.email || '';
  const instagramUrl = contact.instagram || '';
  const facebookUrl = contact.facebook || '';
  const telHref = contact.phone ? `tel:${contact.phone.replace(/\s+/g, '')}` : footer.visitUs.tel;
  const mapsHref = contact.maps_url || footer.visitUs.directionsUrl;
  const whatsappDigits = (contact.whatsapp || footer.visitUs.phone).replace(/\D/g, '');
  const copyright = footerContent.copyright_text || footer.bottomBar.copyright;
  const fssaiText = getFssaiFooterText(footerContent.fssai_license);
  const footerNote = footerContent.note || '';

  return (
    <div id="site-footer" className="site-footer relative bg-cream">
      <div
        className="scallop-top"
        style={{ ['--scallop-top' as string]: 'var(--ds-primary)' }}
        aria-hidden="true"
      />
      <footer className="on-ink pattern-food-dark bg-maroon pt-12 pb-12 text-on-ink">
        <div className="container-page">
          {/* Top Brand + Quick CTA Band */}
          <div className="flex flex-col justify-between gap-6 border-b border-cream/15 pb-10 md:flex-row md:items-end">
            <div>
              <Link
                to="/"
                aria-label="Amol Veg Resto Home"
                className="inline-flex items-center gap-3.5"
              >
                <img
                  src="/logo-96.webp"
                  alt="Amol Veg Resto Logo"
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
                  className="round size-12 shrink-0 rounded-full border border-cream/25 object-contain sm:size-13"
                />
                <span className="font-display text-[26px] leading-none font-semibold tracking-[-0.015em] text-cream sm:text-[32px]">
                  Amol Veg Resto
                </span>
              </Link>
              <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-on-ink-muted">
                {footer.tagline} Serving authentic Sakhar Peth &amp; Pure Vegetarian delicacies in Solapur since 1990.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="/menu/"
                className="round inline-flex h-11 items-center gap-2 rounded-full border border-cream bg-cream px-6 text-[14px] font-semibold text-maroon transition-[transform,background-color] duration-[120ms] ease-[var(--ease-out)] hov:-translate-y-0.5 hov:bg-white prs:scale-[0.97] prs:duration-[80ms]"
              >
                <UtensilsCrossed className="size-4" aria-hidden />
                <span>Explore Menu</span>
                <ArrowRight className="size-4" aria-hidden />
              </a>
              <a
                href="/review"
                target="_blank"
                rel="noopener noreferrer"
                className="round inline-flex h-11 items-center gap-2 rounded-full border border-cream/30 bg-transparent px-6 text-[14px] font-medium text-cream transition-[transform,border-color,color] duration-[120ms] ease-[var(--ease-out)] hov:border-brand-orange-on-dark hov:text-brand-orange-on-dark prs:scale-[0.97] prs:duration-[80ms]"
              >
                <Star className="size-4 text-brand-orange-on-dark" aria-hidden />
                <span>Review Us</span>
              </a>
            </div>
          </div>

          {/* Columns */}
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Col 1: Visit */}
            <div>
              <h3 className="eyebrow text-[#D8BE8E]">Visit Solapur Kitchen</h3>
              <p className="mt-3 text-[14.5px] leading-relaxed text-on-ink-muted">{address}</p>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#E7D2AC] hover:underline"
              >
                <MapPin className="size-4 shrink-0" aria-hidden />
                <span>Get Google Maps Directions</span>
                <ExternalLink className="size-3" aria-hidden />
              </a>
            </div>

            {/* Col 2: Explore */}
            <div>
              <h3 className="eyebrow text-[#D8BE8E]">Explore</h3>
              <ul className="mt-3 flex flex-col gap-2.5 text-[14.5px]">
                <li><Link to="/" className="text-on-ink-muted hover:text-cream">Home</Link></li>
                <li><a href="/menu/" className="text-on-ink-muted hover:text-cream">Digital Menu (280+)</a></li>
                <li><Link to="/about" className="text-on-ink-muted hover:text-cream">Our Story (Since 1990)</Link></li>
                <li><Link to="/gallery" className="text-on-ink-muted hover:text-cream">Photo Gallery</Link></li>
              </ul>
            </div>

            {/* Col 3: Services */}
            <div>
              <h3 className="eyebrow text-[#D8BE8E]">Dining &amp; Service</h3>
              <ul className="mt-3 flex flex-col gap-2.5 text-[14.5px]">
                <li><Link to="/contact" className="text-on-ink-muted hover:text-cream">Table Reservations</Link></li>
                <li><a href="/review" target="_blank" rel="noopener noreferrer" className="text-on-ink-muted hover:text-cream">Share Google Review</a></li>
                <li><Link to="/faq" className="text-on-ink-muted hover:text-cream">Common Questions (FAQ)</Link></li>
                <li>
                  <a
                    href={`https://wa.me/${whatsappDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-on-ink-muted hover:text-cream"
                  >
                    <MessageCircle className="size-4 text-[#D8BE8E]" aria-hidden />
                    <span>WhatsApp Order / Inquiry</span>
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: Contact & Hours */}
            <div>
              <h3 className="eyebrow text-[#D8BE8E]">Open Daily</h3>
              <p className="mt-3 text-[15px] font-medium text-cream">{hours}</p>
              <a
                href={telHref}
                className="mt-2 inline-flex items-center gap-2 text-[15.5px] font-semibold text-[#E7D2AC] hover:underline"
              >
                <Phone className="size-4" aria-hidden />
                <span>{phone}</span>
              </a>
              {altPhone && altPhone !== phone && (
                <p className="mt-1 text-[13px] font-medium text-on-ink-muted">{altPhone}</p>
              )}
              {contactEmail && (
                <a href={`mailto:${contactEmail}`} className="mt-1 block text-[13px] text-on-ink-muted hover:text-cream">
                  {contactEmail}
                </a>
              )}
              <p className="mt-3 text-[12.5px] text-on-ink-muted">{fssaiText}</p>
              {footerNote && (
                <p className="mt-1.5 text-[12px] text-on-ink-muted">{footerNote}</p>
              )}
              {(instagramUrl || facebookUrl) && (
                <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
                  {instagramUrl && (
                    <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="text-[#E7D2AC] hover:underline">
                      Instagram
                    </a>
                  )}
                  {facebookUrl && (
                    <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="text-[#E7D2AC] hover:underline">
                      Facebook
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Legal Strip */}
          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-cream/15 pt-6 text-[13px] text-on-ink-muted sm:flex-row sm:items-center">
            <p>{copyright}</p>
            <div className="flex flex-wrap gap-5">
              <Link to={LEGAL_CONFIG.ROUTES.privacy} className="hover:text-cream">Privacy Policy</Link>
              <Link to={LEGAL_CONFIG.ROUTES.terms} className="hover:text-cream">Terms &amp; Conditions</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Footer;
