import { useEffect } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Route,
  Users,
} from 'lucide-react';
import { siteConfig } from '../../siteConfig';
import { usePublicSite } from '../../lib/publicSite';
import { ButtonAnchor } from '../../components/ui/Button';
import { PageHero, PureVegBadge } from '../../components/ui/Display';
import { SmartImage } from '../../components/ui/SmartImage';

export function ContactPage() {
  const { contactPage } = siteConfig;
  const sitePayload = usePublicSite('contact', 'Contact & Location');
  const siteData = sitePayload?.content || null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const contactInfo = siteData?.contact || {};
  const footerInfo = siteData?.footer || {};

  const displayPhone = contactInfo.phone || siteConfig.seo.primaryPhone;
  const displayAltPhone = contactInfo.alternate_phone || '';
  const displayEmail = contactInfo.email || '';
  const displayTel = displayPhone
    ? `tel:${displayPhone.replace(/\s+/g, '')}`
    : contactPage.info.call.tel;
  const displayAltTel = displayAltPhone
    ? `tel:${displayAltPhone.replace(/\s+/g, '')}`
    : '';
  const displayHours = footerInfo.opening_hours || contactPage.info.hours.detail;
  const displayAddress =
    contactInfo.address ||
    'Gala No 2, Plot 16/1, Karnik Nagar Rd, Near Ashok Chowk, Solapur – 413006';
  const displayMapsUrl = contactInfo.maps_url || siteConfig.seo.googleMapsUrl;
  const whatsappDigits = (contactInfo.whatsapp || siteConfig.footer.visitUs.phone).replace(/\D/g, '');
  const instagramUrl = contactInfo.instagram || '';
  const facebookUrl = contactInfo.facebook || '';

  return (
    <div id="contact-subpage" className="bg-cream text-roast">
      <PageHero
        title="Get In Touch"
        body={contactPage.subtitle}
      />

      {/* Location Map Visual + Direct Call Card Grid */}
      <section className="container-page pt-14 pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:items-start">
          {/* Left: Stylized Solapur Landmark Map + Location & Hours */}
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PureVegBadge label={`Open Today · ${displayHours}`} />
              <span className="eyebrow text-brand-orange-ink">Solapur</span>
            </div>

            {/* Custom Solapur City Map Visual Linking Directly to Google Maps */}
            <a
              href={displayMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Amol Veg Resto Solapur location on Google Maps"
              className="group relative mt-4 block w-full overflow-hidden rounded-[var(--radius-md)] border border-latte bg-sand"
            >
              <SmartImage
                src="/images/solapur-map.jpg"
                fallbackSrc="/images/solapur-map.jpg"
                alt="Illustrated map of Solapur showing Amol Veg Resto on Karnik Nagar Rd near Ashok Chowk and Uphar Bakery"
                optimizeWidth={960}
                loading="lazy"
                containerClassName="w-full min-h-[180px]"
                className="block h-auto w-full transition-transform duration-[180ms] ease-[var(--ease-out)] group-hover:scale-[1.02]"
              />
            </a>

            <div className="mt-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <MapPin className="mt-1 size-5 shrink-0 text-brand-orange-ink" aria-hidden />
                <div>
                  <h2 className="font-sans text-[15px] font-semibold text-roast">{contactPage.info.location.title}</h2>
                  <p className="mt-0.5 text-[14px] leading-relaxed font-normal text-muted">
                    {displayAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-5 shrink-0 text-brand-orange-ink" aria-hidden />
                <div>
                  <h2 className="font-sans text-[15px] font-semibold text-roast">{contactPage.info.hours.title}</h2>
                  <p className="mt-0.5 text-[14px] font-normal text-muted">{displayHours}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonAnchor
                href={displayMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="sm"
                icon={<Route aria-hidden />}
                iconRight={<ExternalLink aria-hidden />}
              >
                Open Google Maps
              </ButtonAnchor>
              {instagramUrl && (
                <ButtonAnchor
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="cream"
                  size="sm"
                >
                  Instagram
                </ButtonAnchor>
              )}
              {facebookUrl && (
                <ButtonAnchor
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="cream"
                  size="sm"
                >
                  Facebook
                </ButtonAnchor>
              )}
            </div>
          </div>

          {/* Right: Prominent Direct Call & Visit Card */}
          <div
            id="contact-direct-card"
            className="scroll-mt-28 rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <span className="eyebrow text-brand-orange-ink">Direct Desk</span>
            <h2 className="display mt-2 text-[34px] text-roast">
              Speak With <span className="text-brand-orange-ink">Our Team</span>
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed font-normal text-muted">
              Call us directly for family table bookings, takeaway parcel pickups, or quick route directions.
            </p>

            <div className="mt-6 rounded-[var(--radius-card)] border border-latte bg-cream p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="round inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-brand-orange/30 bg-brand-orange-soft text-maroon">
                  <Phone className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-sans text-[14px] font-semibold text-roast">{contactPage.info.call.title}</h3>
                  <a
                    href={displayTel}
                    className="mt-0.5 inline-block text-[20px] font-bold tracking-tight text-maroon hover:text-brand-orange-ink"
                  >
                    {displayPhone}
                  </a>
                  {displayAltPhone && displayAltPhone !== displayPhone && (
                    <div className="mt-1 text-[14px] font-medium text-muted">
                      Alt:{' '}
                      <a href={displayAltTel} className="text-roast hover:text-brand-orange-ink hover:underline">
                        {displayAltPhone}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <ButtonAnchor
                  href={displayTel}
                  variant="primary"
                  size="lg"
                  icon={<Phone aria-hidden />}
                  className="w-full justify-center"
                >
                  Call the Restaurant
                </ButtonAnchor>

                <ButtonAnchor
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="cream"
                  size="md"
                  icon={<MessageCircle aria-hidden />}
                  className="w-full justify-center"
                >
                  Chat on WhatsApp
                </ButtonAnchor>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-latte pt-5 text-[14px] text-muted">
              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 size-4.5 shrink-0 text-brand-orange-ink" aria-hidden />
                <span>AC family dining hall, group tables &amp; hygienic takeaway parcel counter open daily ({displayHours}).</span>
              </div>
              {displayEmail && (
                <div className="flex items-center gap-2.5">
                  <Mail className="size-4.5 shrink-0 text-brand-orange-ink" aria-hidden />
                  <a href={`mailto:${displayEmail}`} className="font-medium text-roast hover:text-brand-orange-ink hover:underline">
                    {displayEmail}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ContactPage;
