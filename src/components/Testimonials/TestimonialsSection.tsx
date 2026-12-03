import React from 'react';
import { siteConfig } from '../../siteConfig';
import { ExternalLink, Star } from 'lucide-react';
import './TestimonialsSection.css';

export const TestimonialsSection: React.FC = () => {
  const { testimonials } = siteConfig;

  return (
    <section className="testimonials-section" id="testimonials">
      <div className="container">
        <div className="testimonials-header">
          <h2 className="testimonials-title">
            {testimonials.heading.prefix}{' '}
            <span className="text-orange">{testimonials.heading.highlight}</span>
          </h2>
          <p className="testimonials-rating-line">
            <span className="rating-score">
              <span>{testimonials.rating.score || '3.9'}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1" aria-hidden="true">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>on Google</span>
            </span>
            <span className="rating-dot"> · </span>
            <span className="rating-count">{testimonials.rating.reviewCount}</span>
          </p>
        </div>

        <div className="testimonials-cards-grid">
          {testimonials.reviews.map((rev) => (
            <article key={rev.id} className="review-card">
              <p className="review-text">“{rev.quote}”</p>
              <div className="review-attribution-group">
                <span className="review-attribution-text">{rev.attribution}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="testimonials-actions-wrap">
          <a
            href="#/review"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-review-us-main"
          >
            <Star size={15} fill="currentColor" aria-hidden="true" />
            <span>Review Us</span>
          </a>
          <a
            href={testimonials.googleReviewsLink.href}
            target="_blank"
            rel="noopener noreferrer"
            className="google-reviews-link"
          >
            <span>{testimonials.googleReviewsLink.text}</span>
            <ExternalLink size={14} className="external-icon" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
