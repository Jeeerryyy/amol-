import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Route,
  Send,
  Star,
} from 'lucide-react';
import { siteConfig } from '../../siteConfig';
import { apiUrl } from '../../utils/api';
import { cx } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { Button, ButtonAnchor } from '../../components/ui/Button';
import { Notice, PageHero, PureVegBadge } from '../../components/ui/Display';
import { SelectField, TextArea, TextField } from '../../components/ui/Form';
import { SmartImage } from '../../components/ui/SmartImage';

export function ContactPage() {
  const { contactPage } = siteConfig;
  const sitePayload = usePublicSite('contact', 'Contact & Table Reservations');
  const siteData = sitePayload?.content || null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const contactInfo = siteData?.contact || {};
  const footerInfo = siteData?.footer || {};

  const displayPhone = contactInfo.phone || contactPage.info.call.detail;
  const displayAltPhone = contactInfo.alternate_phone || '';
  const displayEmail = contactInfo.email || '';
  const displayTel = contactInfo.phone
    ? `tel:${contactInfo.phone.replace(/\s+/g, '')}`
    : contactPage.info.call.tel;
  const displayHours = footerInfo.opening_hours || contactPage.info.hours.detail;
  const displayAddress =
    contactInfo.address ||
    'Gala No 2, Plot 16/1, Karnik Nagar Rd, Near Ashok Chowk, Sakhar Peth, Solapur – 413006';
  const displayMapsUrl = contactInfo.maps_url || siteConfig.seo.googleMapsUrl;
  const whatsappDigits = (contactInfo.whatsapp || siteConfig.footer.visitUs.phone).replace(/\D/g, '');
  const instagramUrl = contactInfo.instagram || '';
  const facebookUrl = contactInfo.facebook || '';

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    type: '',
    message: '',
  });
  const [rating, setRating] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    if (submitError) setSubmitError('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const topicPrefix = formData.type ? `[${formData.type}] ` : '';
      const ratingNote = rating > 0 ? ` (Experience Rating: ${rating}/5)` : '';
      const res = await fetch(apiUrl('/api/public/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          message: `${topicPrefix}${formData.message.trim()}${ratingNote}`,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const apiErr =
          typeof json?.error === 'string'
            ? json.error
            : typeof json?.error?.message === 'string'
              ? json.error.message
              : typeof json?.message === 'string'
                ? json.message
                : 'Unable to submit your message. Please try again or call us.';
        setSubmitError(apiErr);
        return;
      }
      window.AmolHaptics?.success();
      setIsSubmitted(true);
    } catch {
      setSubmitError('Network error while sending message. Please call +91 72496 64983 or WhatsApp us.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="contact-subpage" className="bg-cream text-roast">
      <PageHero
        title="Get In Touch"
        body={contactPage.subtitle}
      />

      {/* Location Map Visual + Form Grid */}
      <section className="container-page pt-14 pb-16">
        <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          {/* Left: Stylized Sakhar Peth Landmark Card + Direct Reach Details */}
          <div className="flex flex-col gap-6">
            <div className="overflow-hidden rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <PureVegBadge label={`Open Today · ${displayHours}`} />
                <span className="eyebrow text-brand-orange-ink">Sakhar Peth</span>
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
                  <Phone className="mt-0.5 size-5 shrink-0 text-brand-orange-ink" aria-hidden />
                  <div>
                    <h2 className="font-sans text-[15px] font-semibold text-roast">{contactPage.info.call.title}</h2>
                    <a href={displayTel} className="mt-0.5 inline-block text-[15px] font-semibold text-maroon hover:text-brand-orange-ink">
                      {displayPhone}
                    </a>
                    {displayAltPhone && displayAltPhone !== displayPhone && (
                      <div className="mt-0.5 text-[14px] font-medium text-muted">{displayAltPhone}</div>
                    )}
                    {displayEmail && (
                      <a href={`mailto:${displayEmail}`} className="mt-0.5 block text-[13px] font-medium text-muted hover:text-maroon">
                        {displayEmail}
                      </a>
                    )}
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
                <ButtonAnchor
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="cream"
                  size="sm"
                  icon={<MessageCircle aria-hidden />}
                >
                  WhatsApp Chat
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
          </div>

          {/* Right: Working Inquiry Form */}
          <div
            id="contact-form-card"
            className="scroll-mt-28 rounded-[var(--radius-lg)] border border-latte bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <h2 className="display text-[34px] text-roast">
              {contactPage.form.heading.prefix}{' '}
              <span className="text-brand-orange-ink">{contactPage.form.heading.highlight}</span>
            </h2>
            <p className="mt-1 text-[15px] font-normal text-muted">
              Book a family table, inquire about takeaway parcels, or send your event date.
            </p>

            {isSubmitted ? (
              <div className="mt-6 flex flex-col items-start gap-4 rounded-[var(--radius-card)] border border-latte bg-cream p-6">
                <CheckCircle className="size-9 text-leaf" aria-hidden />
                <h3 className="display text-[28px] text-roast">Message Received!</h3>
                <p className="text-[15px] leading-relaxed font-normal text-muted">
                  Thank you for reaching out to Amol Veg Resto. Our Sakhar Peth team will get back to you promptly.
                </p>
                <div className="flex flex-wrap gap-3">
                  <ButtonAnchor
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hello Amol Veg Resto, I am ${formData.name || 'a guest'}: ${formData.message}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="primary"
                    size="sm"
                    icon={<MessageCircle aria-hidden />}
                  >
                    Chat on WhatsApp
                  </ButtonAnchor>
                  <Button
                    variant="cream"
                    size="sm"
                    onClick={() => {
                      setIsSubmitted(false);
                      setFormData({ name: '', phone: '', email: '', type: '', message: '' });
                      setRating(0);
                    }}
                  >
                    Send Another Inquiry
                  </Button>
                </div>
              </div>
            ) : (
              <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
                {submitError && <Notice tone="error">{submitError}</Notice>}

                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Full Name"
                    name="name"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                  <TextField
                    label="Phone Number"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Email Address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                  <SelectField
                    label="Inquiry Type"
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    required
                  >
                    <option value="" disabled hidden>Select an option</option>
                    <option value="Reservation">Reservation / Table Booking</option>
                    <option value="Parcel">Takeaway / Bulk Parcel</option>
                    <option value="Inquiry">General Inquiry</option>
                    <option value="Feedback">Feedback / Review</option>
                  </SelectField>
                </div>

                <TextArea
                  label="Your Message"
                  name="message"
                  placeholder="Enter your message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                />

                {/* Optional quick experience star picker */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-latte bg-cream px-4 py-2.5">
                  <span className="text-[13px] font-medium text-roast">
                    {contactPage.form.ratingLabel} (optional)
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setRating(s);
                          window.AmolHaptics?.star(s);
                        }}
                        aria-label={`Rate ${s} stars`}
                        className="p-1 transition-transform hov:scale-110"
                      >
                        <Star
                          className={cx(
                            'size-5',
                            s <= rating ? 'fill-brand-orange text-brand-orange' : 'fill-transparent text-muted/45'
                          )}
                          aria-hidden
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  iconRight={<Send aria-hidden />}
                  className="mt-1 w-full"
                >
                  {contactPage.form.buttonText} Inquiry
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default ContactPage;
