import React, { useEffect, useState } from 'react';
import { NavExploreContent } from './websiteTypes';
import { isValidMediaInput, WebsiteImageField } from './WebsiteImageField';

interface NavbarExploreTabProps {
  navExplore: NavExploreContent;
  saving: boolean;
  onSaveNavExplore: (next: NavExploreContent, successMsg?: string) => Promise<boolean>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const NavbarExploreTab: React.FC<NavbarExploreTabProps> = ({
  navExplore,
  saving,
  onSaveNavExplore,
  onNotify,
}) => {
  const [draft, setDraft] = useState<NavExploreContent>(navExplore);

  useEffect(() => {
    setDraft(navExplore);
  }, [navExplore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.heading.trim()) {
      onNotify('Heading is required', 'error');
      return;
    }
    if (!draft.buttonText.trim()) {
      onNotify('Primary button label is required', 'error');
      return;
    }
    if (!isValidMediaInput(draft.image_url) || !isValidMediaInput(draft.fallbackImageUrl)) {
      onNotify('Spotlight image and fallback URLs must be /... or https://...', 'error');
      return;
    }

    await onSaveNavExplore(
      {
        ...draft,
        heading: draft.heading.trim(),
        buttonText: draft.buttonText.trim(),
        buttonLink: draft.buttonLink.trim() || '/menu/',
        image_url: draft.image_url.trim(),
        alt_text: draft.alt_text.trim(),
        fallbackImageUrl: draft.fallbackImageUrl.trim() || '/images/hero-dish-card.jpg',
        phone: draft.phone.trim(),
      },
      'Navigation Explore card updated successfully'
    );
  };

  return (
    <div style={{ maxWidth: '780px' }}>
      <form onSubmit={handleSubmit} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>
            Navigation Bar → Explore Spotlight Card
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
            Controls the spotlight card displayed inside the top navigation bar&apos;s Explore drawer across all pages.
          </p>
        </div>

        <div className="admin-grid-2">
          <div>
            <label className="admin-form-label">Left Pure Veg Badge</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.badgeLeft}
              onChange={(e) => setDraft({ ...draft, badgeLeft: e.target.value })}
              placeholder="100% Pure Vegetarian · Since 1990"
              maxLength={100}
            />
          </div>
          <div>
            <label className="admin-form-label">Right Highlight Tag</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.badgeRight}
              onChange={(e) => setDraft({ ...draft, badgeRight: e.target.value })}
              placeholder="Solapur Favourite"
              maxLength={80}
            />
          </div>
        </div>

        <WebsiteImageField
          label="Spotlight Card Photo"
          value={draft.image_url}
          publicId={draft.image_public_id}
          fallbackUrl={draft.fallbackImageUrl || '/images/hero-dish-card.jpg'}
          clearLabel="Remove Photo (Use Fallback)"
          helperText="Clearing the photo automatically falls back to the Fallback Image URL below."
          onNotify={onNotify}
          onChange={(nextUrl, nextPublicId) =>
            setDraft({
              ...draft,
              image_url: nextUrl,
              image_public_id: nextPublicId,
            })
          }
        />

        <div className="admin-grid-2">
          <div>
            <label className="admin-form-label">Image Alt Text (Accessibility &amp; SEO)</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.alt_text}
              onChange={(e) => setDraft({ ...draft, alt_text: e.target.value })}
              placeholder="Steaming Pure Vegetarian Paneer Gravy and Tandoor Roti at Amol Veg Resto"
              maxLength={240}
            />
          </div>
          <div>
            <label className="admin-form-label">Fallback Image URL</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.fallbackImageUrl}
              onChange={(e) => setDraft({ ...draft, fallbackImageUrl: e.target.value })}
              placeholder="/images/hero-dish-card.jpg"
              maxLength={300}
            />
          </div>
        </div>

        <div>
          <label className="admin-form-label">Card Heading *</label>
          <input
            type="text"
            className="admin-form-input"
            value={draft.heading}
            onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
            placeholder="Solapur's Family Table"
            maxLength={120}
            required
          />
        </div>

        <div>
          <label className="admin-form-label">Address Line</label>
          <textarea
            className="admin-form-input"
            rows={2}
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            placeholder="Gala No 2, Plot 16/1, Karnik Nagar Road, Near Ashok Chowk, Solapur, Maharashtra - 413006"
            maxLength={300}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div>
            <label className="admin-form-label">Primary Button Label *</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.buttonText}
              onChange={(e) => setDraft({ ...draft, buttonText: e.target.value })}
              placeholder="Explore 280+ Menu"
              maxLength={80}
              required
            />
          </div>
          <div>
            <label className="admin-form-label">Primary Button Link</label>
            <input
              type="text"
              className="admin-form-input"
              value={draft.buttonLink}
              onChange={(e) => setDraft({ ...draft, buttonLink: e.target.value })}
              placeholder="/menu/"
              maxLength={300}
            />
          </div>
          <div>
            <label className="admin-form-label">Phone Number (Call Pill)</label>
            <input
              type="tel"
              className="admin-form-input"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder="+91 72496 64983"
              maxLength={32}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Explore Card'}
          </button>
        </div>
      </form>
    </div>
  );
};
