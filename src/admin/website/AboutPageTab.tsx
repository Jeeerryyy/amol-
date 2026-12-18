import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from 'lucide-react';
import { optimizeImageUrl } from '../../utils/network';
import { AboutHeroContent, AboutHeroSlide, AboutStoryContent } from './websiteTypes';
import { isValidMediaInput, WebsiteImageField } from './WebsiteImageField';

interface AboutPageTabProps {
  aboutHero: AboutHeroContent;
  aboutStory: AboutStoryContent;
  savingHero: boolean;
  savingStory: boolean;
  onSaveAboutHero: (next: AboutHeroContent, successMsg?: string) => Promise<boolean>;
  onSaveAboutStory: (next: AboutStoryContent, successMsg?: string) => Promise<boolean>;
  onRequestConfirm: (opts: { title: string; message: string; onConfirm: () => void }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const AboutPageTab: React.FC<AboutPageTabProps> = ({
  aboutHero,
  aboutStory,
  savingHero,
  savingStory,
  onSaveAboutHero,
  onSaveAboutStory,
  onRequestConfirm,
  onNotify,
}) => {
  const [heroSettings, setHeroSettings] = useState({
    intervalMs: aboutHero.intervalMs,
    fallbackImageUrl: aboutHero.fallbackImageUrl,
  });

  React.useEffect(() => {
    setHeroSettings({
      intervalMs: aboutHero.intervalMs,
      fallbackImageUrl: aboutHero.fallbackImageUrl,
    });
  }, [aboutHero.intervalMs, aboutHero.fallbackImageUrl]);

  const [storyDraft, setStoryDraft] = useState<AboutStoryContent>(aboutStory);
  React.useEffect(() => {
    setStoryDraft(aboutStory);
  }, [aboutStory]);

  const [editingSlide, setEditingSlide] = useState<AboutHeroSlide | null>(null);
  const [isNewSlide, setIsNewSlide] = useState(false);

  const handleSaveHeroSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const interval = Number(heroSettings.intervalMs);
    if (!Number.isFinite(interval) || interval < 1000 || interval > 10000) {
      onNotify('Auto-rotate interval must be between 1000ms and 10000ms', 'error');
      return;
    }
    if (!isValidMediaInput(heroSettings.fallbackImageUrl)) {
      onNotify('Fallback image URL must be /... or https://...', 'error');
      return;
    }
    await onSaveAboutHero(
      {
        ...aboutHero,
        intervalMs: Math.round(interval),
        fallbackImageUrl: heroSettings.fallbackImageUrl.trim() || '/images/hero-storefront.jpg',
      },
      'About Hero slider settings saved'
    );
  };

  const openNewSlideModal = () => {
    if (aboutHero.slides.length >= 20) {
      onNotify('Maximum 20 branch slides allowed', 'error');
      return;
    }
    setIsNewSlide(true);
    setEditingSlide({
      id: `branch-${Date.now()}`,
      url: '',
      public_id: null,
      alt_text: '',
      caption: '',
    });
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;
    if (!editingSlide.url.trim() || !isValidMediaInput(editingSlide.url)) {
      onNotify('Please upload a branch photo or enter a valid image URL', 'error');
      return;
    }
    const cleanSlide: AboutHeroSlide = {
      ...editingSlide,
      url: editingSlide.url.trim(),
      alt_text: (editingSlide.alt_text || '').trim(),
      caption: (editingSlide.caption || '').trim(),
    };
    const nextSlides = isNewSlide
      ? [...aboutHero.slides, cleanSlide]
      : aboutHero.slides.map((s) => (s.id === cleanSlide.id ? cleanSlide : s));

    const ok = await onSaveAboutHero(
      { ...aboutHero, slides: nextSlides },
      isNewSlide ? 'Branch slide added' : 'Branch slide updated'
    );
    if (ok) {
      setEditingSlide(null);
      setIsNewSlide(false);
    }
  };

  const handleMoveSlide = async (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= aboutHero.slides.length) return;
    const nextSlides = [...aboutHero.slides];
    const [moved] = nextSlides.splice(index, 1);
    nextSlides.splice(target, 0, moved);
    await onSaveAboutHero({ ...aboutHero, slides: nextSlides }, 'Branch slide order updated');
  };

  const handleDeleteSlide = (slide: AboutHeroSlide, index: number) => {
    onRequestConfirm({
      title: 'Delete Branch Slide',
      message: `Remove "${slide.caption || `Branch Slide #${index + 1}`}" from the About Hero slider?`,
      onConfirm: () => {
        const nextSlides = aboutHero.slides.filter((s) => s.id !== slide.id);
        void onSaveAboutHero({ ...aboutHero, slides: nextSlides }, 'Branch slide deleted');
      },
    });
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyDraft.narrative.trim()) {
      onNotify('Story narrative is required', 'error');
      return;
    }
    if (!isValidMediaInput(storyDraft.image_url) || !isValidMediaInput(storyDraft.fallbackImageUrl)) {
      onNotify('Story image and fallback URLs must be /... or https://...', 'error');
      return;
    }
    await onSaveAboutStory(
      {
        ...storyDraft,
        narrative: storyDraft.narrative.trim(),
        image_url: storyDraft.image_url.trim(),
        fallbackImageUrl: storyDraft.fallbackImageUrl.trim() || '/images/hero-dish-card.jpg',
        alt_text: storyDraft.alt_text.trim(),
      },
      'About "Our Story" section saved'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Part 1: About Hero Branch Slider */}
      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>
              About Page Hero Branch Slider ({aboutHero.slides.length})
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
              Auto-rotates every {(aboutHero.intervalMs / 1000).toFixed(1)}s with crossfade, swipe, hover pause & optional branch captions. 1 slide displays statically without sliding.
            </p>
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={savingHero}
            onClick={openNewSlideModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Add Branch Slide
          </button>
        </div>

        {/* Interval & Fallback */}
        <form
          onSubmit={handleSaveHeroSettings}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            padding: '14px',
            borderRadius: '8px',
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ minWidth: '220px', flex: '0 0 auto' }}>
              <label className="admin-form-label">Auto-Rotate Interval (ms)</label>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input
                  type="number"
                  min={1000}
                  max={10000}
                  step={100}
                  className="admin-form-input"
                  style={{ width: '110px' }}
                  value={heroSettings.intervalMs}
                  onChange={(e) =>
                    setHeroSettings({ ...heroSettings, intervalMs: Number(e.target.value) || 1800 })
                  }
                />
                {[1500, 1800, 2000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`admin-btn admin-btn-sm ${
                      heroSettings.intervalMs === preset ? 'admin-btn-primary' : 'admin-btn-outline'
                    }`}
                    onClick={() => setHeroSettings({ ...heroSettings, intervalMs: preset })}
                  >
                    {(preset / 1000).toFixed(1)}s
                  </button>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '220px' }}>
              <label className="admin-form-label">Fallback Image URL (When 0 slides or image error)</label>
              <input
                type="text"
                className="admin-form-input"
                value={heroSettings.fallbackImageUrl}
                onChange={(e) =>
                  setHeroSettings({ ...heroSettings, fallbackImageUrl: e.target.value })
                }
                placeholder="/images/hero-storefront.jpg"
              />
            </div>

            <button type="submit" className="admin-btn admin-btn-primary" disabled={savingHero}>
              {savingHero ? 'Saving...' : 'Save Timing & Fallback'}
            </button>
          </div>
        </form>

        {/* Slides list */}
        {aboutHero.slides.length === 0 ? (
          <div
            style={{
              border: '1px dashed #d1d5db',
              borderRadius: '8px',
              padding: '24px',
              textAlign: 'center',
              color: '#6b7280',
            }}
          >
            No branch slides configured — fallback image ({aboutHero.fallbackImageUrl}) displays on `/about`.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {aboutHero.slides.map((slide, idx) => (
              <div
                key={slide.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  background: '#fff',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#9ca3af', width: '24px' }}>
                  #{idx + 1}
                </span>

                <img
                  src={optimizeImageUrl(slide.url, 260) || aboutHero.fallbackImageUrl}
                  alt={slide.alt_text || slide.caption || `Branch slide ${idx + 1}`}
                  onError={(e) => {
                    e.currentTarget.src = aboutHero.fallbackImageUrl || '/images/hero-storefront.jpg';
                  }}
                  style={{
                    width: '88px',
                    height: '52px',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    background: '#f8fafc',
                    flexShrink: 0,
                  }}
                />

                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: '#111827' }}>
                    {slide.caption || `(Branch Slide #${idx + 1} — No caption)`}
                  </div>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                    Alt: {slide.alt_text || 'Auto-generated fallback'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={savingHero || idx === 0}
                    onClick={() => void handleMoveSlide(idx, 'up')}
                    title="Move Up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={savingHero || idx === aboutHero.slides.length - 1}
                    onClick={() => void handleMoveSlide(idx, 'down')}
                    title="Move Down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={savingHero}
                    onClick={() => {
                      setIsNewSlide(false);
                      setEditingSlide({ ...slide });
                    }}
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    disabled={savingHero}
                    onClick={() => handleDeleteSlide(slide, idx)}
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Part 2: "Our Story" Section */}
      <div className="admin-card">
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>
            About Page "Our Story" Section
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
            Upload or replace the "From Our Owner" / Our Story photo, alt text, fallback image, narrative, and founder quote.
          </p>
        </div>

        <form onSubmit={handleSaveStory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <WebsiteImageField
            label="Our Story Image"
            value={storyDraft.image_url}
            publicId={storyDraft.image_public_id}
            fallbackUrl={storyDraft.fallbackImageUrl || '/images/hero-dish-card.jpg'}
            clearLabel="Remove Photo (Use Fallback)"
            helperText="Removing the custom photo will automatically display the Fallback Image on the About page."
            onNotify={onNotify}
            onChange={(nextUrl, nextPublicId) =>
              setStoryDraft({
                ...storyDraft,
                image_url: nextUrl,
                image_public_id: nextPublicId,
              })
            }
          />

          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Image Alt Text</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.alt_text}
                onChange={(e) => setStoryDraft({ ...storyDraft, alt_text: e.target.value })}
                placeholder="Freshly prepared vegetarian dishes at Amol Veg Resto"
                maxLength={240}
              />
            </div>
            <div>
              <label className="admin-form-label">Fallback Image URL</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.fallbackImageUrl}
                onChange={(e) => setStoryDraft({ ...storyDraft, fallbackImageUrl: e.target.value })}
                placeholder="/images/hero-dish-card.jpg"
                maxLength={300}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div>
              <label className="admin-form-label">Eyebrow</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.eyebrow}
                onChange={(e) => setStoryDraft({ ...storyDraft, eyebrow: e.target.value })}
                placeholder="From Our Kitchen Table"
                maxLength={80}
              />
            </div>
            <div>
              <label className="admin-form-label">Heading Prefix</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.headingPrefix}
                onChange={(e) => setStoryDraft({ ...storyDraft, headingPrefix: e.target.value })}
                placeholder="From"
                maxLength={80}
              />
            </div>
            <div>
              <label className="admin-form-label">Heading Accent</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.headingHighlight}
                onChange={(e) => setStoryDraft({ ...storyDraft, headingHighlight: e.target.value })}
                placeholder="Our Owner"
                maxLength={100}
              />
            </div>
          </div>

          <div>
            <label className="admin-form-label">Story Narrative *</label>
            <textarea
              className="admin-form-input"
              rows={3}
              value={storyDraft.narrative}
              onChange={(e) => setStoryDraft({ ...storyDraft, narrative: e.target.value })}
              placeholder="Write the story paragraph..."
              maxLength={2000}
              required
            />
          </div>

          <div>
            <label className="admin-form-label">Featured Quote</label>
            <textarea
              className="admin-form-input"
              rows={2}
              value={storyDraft.quote}
              onChange={(e) => setStoryDraft({ ...storyDraft, quote: e.target.value })}
              placeholder="Founder quote..."
              maxLength={1000}
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Author Name</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.author}
                onChange={(e) => setStoryDraft({ ...storyDraft, author: e.target.value })}
                placeholder="Amol"
                maxLength={100}
              />
            </div>
            <div>
              <label className="admin-form-label">Author Role / Attribution</label>
              <input
                type="text"
                className="admin-form-input"
                value={storyDraft.authorRole}
                onChange={(e) => setStoryDraft({ ...storyDraft, authorRole: e.target.value })}
                placeholder="Founder · Amol Veg Resto"
                maxLength={120}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={savingStory}>
              {savingStory ? 'Saving...' : 'Save Our Story'}
            </button>
          </div>
        </form>
      </div>

      {/* Add / Edit Branch Slide Modal */}
      {editingSlide && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="admin-modal-title" style={{ margin: 0 }}>
                {isNewSlide ? 'Add Branch Hero Slide' : 'Edit Branch Hero Slide'}
              </h3>
              <button
                type="button"
                className="admin-btn admin-btn-outline admin-btn-sm"
                onClick={() => {
                  setEditingSlide(null);
                  setIsNewSlide(false);
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <WebsiteImageField
                label="Branch Photo"
                required
                value={editingSlide.url}
                publicId={editingSlide.public_id}
                fallbackUrl={aboutHero.fallbackImageUrl}
                onNotify={onNotify}
                onChange={(nextUrl, nextPublicId) =>
                  setEditingSlide({
                    ...editingSlide,
                    url: nextUrl,
                    public_id: nextPublicId,
                  })
                }
              />

              <div>
                <label className="admin-form-label">Branch Caption Badge (Optional)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingSlide.caption}
                  onChange={(e) => setEditingSlide({ ...editingSlide, caption: e.target.value })}
                  placeholder="e.g. Main Branch · Karnik Nagar Road"
                  maxLength={120}
                />
              </div>

              <div>
                <label className="admin-form-label">Alt Text (Accessibility & SEO)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingSlide.alt_text}
                  onChange={(e) => setEditingSlide({ ...editingSlide, alt_text: e.target.value })}
                  placeholder="Describe this branch or exterior view"
                  maxLength={240}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline"
                  onClick={() => {
                    setEditingSlide(null);
                    setIsNewSlide(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={savingHero}>
                  {savingHero ? 'Saving...' : isNewSlide ? 'Add Slide' : 'Save Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
