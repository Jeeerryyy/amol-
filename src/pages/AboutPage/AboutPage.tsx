import React, { useEffect } from 'react';
import { siteConfig } from '../../siteConfig';
import { BotanicalLeaf } from '../../components/common/BotanicalLeaf';
import { Wind, Users, Sparkles, ShoppingBag, ArrowRight } from 'lucide-react';
import './AboutPage.css';

export const AboutPage: React.FC = () => {
  const { aboutPage } = siteConfig;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const amenities = [
    {
      id: 'ac',
      title: 'Air-Conditioned Dining Hall',
      subtitle: 'Comfortable climate-controlled ambiance',
      icon: Wind,
    },
    {
      id: 'family',
      title: 'Spacious Family Seating',
      subtitle: 'Dedicated comfortable seating for families',
      icon: Users,
    },
    {
      id: 'hygiene',
      title: 'Spotless Hygiene Standards',
      subtitle: 'Strict daily sanitization and pure cooking',
      icon: Sparkles,
    },
    {
      id: 'takeaway',
      title: 'Quick Takeaway & Parcel Counter',
      subtitle: 'Piping-hot meals packed swiftly to go',
      icon: ShoppingBag,
    },
  ];

  return (
    <div className="about-subpage" id="about-subpage">
      <section className="about-hero-media" aria-label="Amol Veg Resto Storefront">
        <div className="about-hero-media-wrap">
          <img
            src={aboutPage.hero.sketchSrc}
            alt={aboutPage.hero.sketchAlt}
            className="about-hero-media-img"
            loading="eager"
          />
        </div>
      </section>

      <BotanicalLeaf position="bottom-right" width={230} opacity={0.88} />

      <section className="about-intro-section" aria-label="About Amol Veg Resto">
        <BotanicalLeaf
          position="custom"
          width={180}
          opacity={0.82}
          style={{ top: '-10px', left: '0' }}
        />

        <div className="container about-intro-container">
          <div className="about-hero-text-block">
            <h1 className="about-hero-title">
              {aboutPage.hero.heading.prefix}{' '}
              <span className="text-orange">{aboutPage.hero.heading.highlight}</span>
            </h1>

            <div className="about-hero-desc-wrap">
              <p className="about-hero-desc">{aboutPage.hero.description}</p>
            </div>
          </div>

          <div className="about-stats-plaque" aria-label="Restaurant Highlights & Heritage">
            {aboutPage.stats.map((stat, i) => (
              <React.Fragment key={stat.label}>
                <div className="about-stat-col">
                  <span className="stat-number">{stat.value}</span>
                  <span className="stat-label">{stat.label}</span>
                </div>
                {i < aboutPage.stats.length - 1 && (
                  <div className="stat-divider-line" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      <div className="container about-page-container">
        <section className="about-owner-block" aria-label="From Our Owner">
          <div className="about-owner-media-col">
            <div className="about-arch-wrapper">
              <div className="about-arch-backdrop-disc" aria-hidden="true" />
              <div className="about-arch-card">
                <img
                  src={aboutPage.owner.image.src}
                  alt={aboutPage.owner.image.alt}
                  className="about-owner-placeholder"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>

          <div className="about-owner-content-col">
            <h2 className="about-owner-heading">
              {aboutPage.owner.heading.prefix}{' '}
              <span className="text-orange">{aboutPage.owner.heading.highlight}</span>
            </h2>

            <p className="about-owner-narrative">{aboutPage.owner.narrative}</p>

            <div className="about-quote-card">
              <p className="about-quote-text">“{aboutPage.owner.quote}”</p>
              <div className="about-quote-author">— {aboutPage.owner.author}</div>
            </div>
          </div>
        </section>

        <section className="about-space-block" aria-label="Our Dining Space">
          <div className="about-space-media-col">
            <div className="about-space-stack">
              <div className="space-primary-card">
                <img
                  src={aboutPage.space.mainImage.src}
                  alt={aboutPage.space.mainImage.alt}
                  className="space-primary-placeholder"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="space-secondary-card">
                <img
                  src={aboutPage.space.secondaryImage.src}
                  alt={aboutPage.space.secondaryImage.alt}
                  className="space-secondary-placeholder"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>

          <div className="about-space-content-col">
            <h2 className="about-space-heading">
              {aboutPage.space.heading.prefix}{' '}
              <span className="text-orange">{aboutPage.space.heading.highlight}</span>
            </h2>

            <p className="about-space-desc">{aboutPage.space.paragraph}</p>

            <div className="about-amenities-hospitality-grid">
              {amenities.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div key={item.id} className="amenity-hospitality-card">
                    <div className="amenity-hospitality-header">
                      <IconComponent size={16} color="var(--color-accent-orange)" strokeWidth={2} aria-hidden="true" />
                      <h3 className="amenity-hospitality-title">{item.title}</h3>
                    </div>
                    <p className="amenity-hospitality-sub">{item.subtitle}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="about-visit-cta" aria-label="Visit Amol Veg Resto">
          <div className="cta-inner-card">
            <h2 className="cta-heading">{aboutPage.visitCta.heading}</h2>
            <p className="cta-desc">{aboutPage.visitCta.description}</p>
            <div className="cta-buttons-row">
              <a href={aboutPage.visitCta.menuBtnHref} className="cta-btn cta-btn-primary">
                <span>{aboutPage.visitCta.menuBtnText}</span>
              </a>
              <a href={aboutPage.visitCta.contactBtnHref} className="cta-btn cta-btn-secondary">
                <span>{aboutPage.visitCta.contactBtnText}</span>
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
