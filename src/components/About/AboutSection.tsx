import React from 'react';
import { siteConfig } from '../../siteConfig';
import './AboutSection.css';

export const AboutSection: React.FC = () => {
  const { about } = siteConfig;

  return (
    <section className="about-section" id="about">
      <div className="container about-container">
        {/* Left Column: Story Copy */}
        <div className="about-col-text">
          <h2 className="about-heading">
            {about.heading.prefix}{' '}
            <span className="text-orange">{about.heading.highlight}</span>
          </h2>
          <p className="about-paragraph">{about.paragraph}</p>
          <a href={about.button.href} className="about-outline-btn">
            {about.button.text}
          </a>
        </div>

        {/* Right Column: Layered Peach Card & Photo */}
        <div className="about-col-media">
          <div className="about-media-stack">
            {/* Background rotated peach card */}
            <div className="about-peach-card" aria-hidden="true" />
            {/* Front main photo with fixed dimensions */}
            <div className="about-image-card">
              <img
                src={about.image.src}
                alt={about.image.alt}
                className="about-front-placeholder"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
