import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from 'lucide-react';
import { optimizeImageUrl } from '../../utils/network';
import { HomeShowcaseContent, HomeShowcaseItem } from './websiteTypes';
import { isValidMediaInput, WebsiteImageField } from './WebsiteImageField';

interface HomeShowcaseTabProps {
  showcase: HomeShowcaseContent;
  saving: boolean;
  onSaveShowcase: (next: HomeShowcaseContent, successMsg?: string) => Promise<boolean>;
  onRequestConfirm: (opts: { title: string; message: string; onConfirm: () => void }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const HomeShowcaseTab: React.FC<HomeShowcaseTabProps> = ({
  showcase,
  saving,
  onSaveShowcase,
  onRequestConfirm,
  onNotify,
}) => {
  const [textDraft, setTextDraft] = useState({
    badge: showcase.badge,
    heading: showcase.heading,
    subtext: showcase.subtext,
    buttonText: showcase.buttonText,
    buttonLink: showcase.buttonLink,
  });

  // Sync local text draft whenever parent reloads from server
  React.useEffect(() => {
    setTextDraft({
      badge: showcase.badge,
      heading: showcase.heading,
      subtext: showcase.subtext,
      buttonText: showcase.buttonText,
      buttonLink: showcase.buttonLink,
    });
  }, [showcase.badge, showcase.heading, showcase.subtext, showcase.buttonText, showcase.buttonLink]);

  const [editingItem, setEditingItem] = useState<HomeShowcaseItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  const handleSaveText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft.heading.trim()) {
      onNotify('Section heading is required', 'error');
      return;
    }
    if (!textDraft.buttonText.trim()) {
      onNotify('Button label is required', 'error');
      return;
    }
    await onSaveShowcase(
      {
        ...showcase,
        ...textDraft,
        heading: textDraft.heading.trim(),
        buttonText: textDraft.buttonText.trim(),
        buttonLink: textDraft.buttonLink.trim() || '/gallery',
      },
      'Homepage Dine-In & Gallery text updated'
    );
  };

  const openNewModal = () => {
    if (showcase.items.length >= 40) {
      onNotify('Maximum 40 showcase cards allowed', 'error');
      return;
    }
    setIsNewItem(true);
    setEditingItem({
      id: `hs-${Date.now()}`,
      title: '',
      caption: '',
      alt_text: '',
      image_url: '',
      public_id: null,
    });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (!editingItem.image_url.trim() || !isValidMediaInput(editingItem.image_url)) {
      onNotify('Please upload an image or provide a valid image URL', 'error');
      return;
    }
    const cleanItem: HomeShowcaseItem = {
      ...editingItem,
      title: editingItem.title.trim(),
      caption: editingItem.caption.trim(),
      alt_text: (editingItem.alt_text || '').trim(),
      image_url: editingItem.image_url.trim(),
    };
    const nextItems = isNewItem
      ? [...showcase.items, cleanItem]
      : showcase.items.map((item) => (item.id === cleanItem.id ? cleanItem : item));

    const ok = await onSaveShowcase(
      { ...showcase, items: nextItems },
      isNewItem ? 'Showcase card added' : 'Showcase card updated'
    );
    if (ok) {
      setEditingItem(null);
      setIsNewItem(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= showcase.items.length) return;
    const nextItems = [...showcase.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    await onSaveShowcase({ ...showcase, items: nextItems }, 'Showcase card order updated');
  };

  const handleDelete = (item: HomeShowcaseItem) => {
    onRequestConfirm({
      title: 'Delete Showcase Card',
      message: `Remove "${item.title || item.caption || 'this photo'}" from Homepage Dine-In & Gallery?`,
      onConfirm: () => {
        const nextItems = showcase.items.filter((x) => x.id !== item.id);
        void onSaveShowcase({ ...showcase, items: nextItems }, 'Showcase card deleted');
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Feature CTA Card Settings */}
      <div className="admin-card">
        <div style={{ marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>
            Homepage "Dine-In & Gallery" Banner Card
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
            Controls the maroon feature card shown beside the gallery cards on desktop and pinned below the continuous marquee on mobile.
          </p>
        </div>

        <form onSubmit={handleSaveText} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Badge Label</label>
              <input
                type="text"
                className="admin-form-input"
                value={textDraft.badge}
                onChange={(e) => setTextDraft({ ...textDraft, badge: e.target.value })}
                placeholder="Dine-In & Gallery"
                maxLength={80}
              />
            </div>
            <div>
              <label className="admin-form-label">Section Heading *</label>
              <input
                type="text"
                className="admin-form-input"
                value={textDraft.heading}
                onChange={(e) => setTextDraft({ ...textDraft, heading: e.target.value })}
                placeholder="Inside Our Kitchen & Hall"
                maxLength={160}
                required
              />
            </div>
          </div>

          <div>
            <label className="admin-form-label">Subtext</label>
            <textarea
              className="admin-form-input"
              rows={2}
              value={textDraft.subtext}
              onChange={(e) => setTextDraft({ ...textDraft, subtext: e.target.value })}
              placeholder="Real plates from Solapur, crisp tandoori spreads, and spotless AC dining."
              maxLength={400}
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Button Label *</label>
              <input
                type="text"
                className="admin-form-input"
                value={textDraft.buttonText}
                onChange={(e) => setTextDraft({ ...textDraft, buttonText: e.target.value })}
                placeholder="View Gallery"
                maxLength={80}
                required
              />
            </div>
            <div>
              <label className="admin-form-label">Button Link</label>
              <input
                type="text"
                className="admin-form-input"
                value={textDraft.buttonLink}
                onChange={(e) => setTextDraft({ ...textDraft, buttonLink: e.target.value })}
                placeholder="/gallery"
                maxLength={300}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Banner Copy'}
            </button>
          </div>
        </form>
      </div>

      {/* Photo Cards List */}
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
              Showcase Photo Cards ({showcase.items.length})
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
              Mobile view auto-scrolls continuously when 2+ cards exist, centers cleanly at 1 card, and gracefully shows just the CTA card at 0 cards.
            </p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={openNewModal}
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Add Showcase Card
          </button>
        </div>

        {showcase.items.length === 0 ? (
          <div
            style={{
              border: '1px dashed #d1d5db',
              borderRadius: '8px',
              padding: '28px',
              textAlign: 'center',
              color: '#6b7280',
            }}
          >
            No showcase photo cards right now. Only the "Inside Our Kitchen & Hall" card renders until you add cards.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {showcase.items.map((item, idx) => (
              <div
                key={item.id}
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
                  src={optimizeImageUrl(item.image_url, 240) || '/images/hero-dish-card.jpg'}
                  alt={item.alt_text || item.title || 'Showcase card'}
                  onError={(e) => {
                    e.currentTarget.src = '/images/hero-dish-card.jpg';
                  }}
                  style={{
                    width: '72px',
                    height: '54px',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    background: '#f8fafc',
                    flexShrink: 0,
                  }}
                />

                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: '#111827' }}>
                    {item.title || item.caption || '(Untitled Photo)'}
                  </div>
                  {item.caption && item.caption !== item.title && (
                    <div style={{ fontSize: '12px', color: '#4b5563', marginTop: '2px' }}>
                      Caption: {item.caption}
                    </div>
                  )}
                  <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                    Alt: {item.alt_text || 'Auto-generated fallback'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving || idx === 0}
                    onClick={() => void handleMove(idx, 'up')}
                    title="Move Up"
                    aria-label="Move Up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving || idx === showcase.items.length - 1}
                    onClick={() => void handleMove(idx, 'down')}
                    title="Move Down"
                    aria-label="Move Down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving}
                    onClick={() => {
                      setIsNewItem(false);
                      setEditingItem({ ...item });
                    }}
                    title="Edit"
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    disabled={saving}
                    onClick={() => handleDelete(item)}
                    title="Delete"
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

      {/* Add / Edit Modal */}
      {editingItem && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="admin-modal-title" style={{ margin: 0 }}>
                {isNewItem ? 'Add Showcase Card' : 'Edit Showcase Card'}
              </h3>
              <button
                type="button"
                className="admin-btn admin-btn-outline admin-btn-sm"
                onClick={() => {
                  setEditingItem(null);
                  setIsNewItem(false);
                }}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <WebsiteImageField
                label="Showcase Image"
                required
                value={editingItem.image_url}
                publicId={editingItem.public_id}
                fallbackUrl="/images/hero-dish-card.jpg"
                clearLabel="Clear Photo"
                onNotify={onNotify}
                onChange={(nextUrl, nextPublicId) =>
                  setEditingItem({
                    ...editingItem,
                    image_url: nextUrl,
                    public_id: nextPublicId,
                  })
                }
              />

              <div>
                <label className="admin-form-label">Card Title</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  placeholder="e.g. Rich Paneer Gravies"
                  maxLength={120}
                />
              </div>

              <div>
                <label className="admin-form-label">Caption (Subtitle / Overlay)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingItem.caption}
                  onChange={(e) => setEditingItem({ ...editingItem, caption: e.target.value })}
                  placeholder="e.g. Prepared fresh in pure butter & handpicked spices"
                  maxLength={200}
                />
              </div>

              <div>
                <label className="admin-form-label">Alt Text (SEO & Accessibility)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingItem.alt_text}
                  onChange={(e) => setEditingItem({ ...editingItem, alt_text: e.target.value })}
                  placeholder="Describe what appears in this image"
                  maxLength={240}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline"
                  onClick={() => {
                    setEditingItem(null);
                    setIsNewItem(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : isNewItem ? 'Add Card' : 'Save Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
