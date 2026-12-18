import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, Upload, X } from 'lucide-react';
import { ADMIN_IMAGE_ACCEPT, adminApi } from '../adminApi';
import { optimizeImageUrl } from '../../utils/network';
import { BannerSlideImage, PureVegBannerContent } from './websiteTypes';
import { isValidMediaInput, WebsiteImageField } from './WebsiteImageField';

interface HeroBannerTabProps {
  banner: PureVegBannerContent;
  saving: boolean;
  onSaveBanner: (next: PureVegBannerContent, successMsg?: string) => Promise<boolean>;
  onRequestConfirm: (opts: { title: string; message: string; onConfirm: () => void }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const HeroBannerTab: React.FC<HeroBannerTabProps> = ({
  banner,
  saving,
  onSaveBanner,
  onRequestConfirm,
  onNotify,
}) => {
  const replaceSetInputRef = useRef<HTMLInputElement>(null);
  const [replacingSetStatus, setReplacingSetStatus] = useState<string | null>(null);

  const [copyDraft, setCopyDraft] = useState({
    eyebrow: banner.eyebrow,
    headingLine1: banner.headingLine1,
    headingLine2Prefix: banner.headingLine2Prefix,
    headingHighlight: banner.headingHighlight,
    description: banner.description,
    buttonText: banner.buttonText,
    buttonLink: banner.buttonLink,
    fallbackImageUrl: banner.fallbackImageUrl,
    fallbackPublicId: banner.fallbackPublicId || null,
  });

  React.useEffect(() => {
    setCopyDraft({
      eyebrow: banner.eyebrow,
      headingLine1: banner.headingLine1,
      headingLine2Prefix: banner.headingLine2Prefix,
      headingHighlight: banner.headingHighlight,
      description: banner.description,
      buttonText: banner.buttonText,
      buttonLink: banner.buttonLink,
      fallbackImageUrl: banner.fallbackImageUrl,
      fallbackPublicId: banner.fallbackPublicId || null,
    });
  }, [
    banner.eyebrow,
    banner.headingLine1,
    banner.headingLine2Prefix,
    banner.headingHighlight,
    banner.description,
    banner.buttonText,
    banner.buttonLink,
    banner.fallbackImageUrl,
    banner.fallbackPublicId,
  ]);

  const [editingImage, setEditingImage] = useState<BannerSlideImage | null>(null);
  const [isNewImage, setIsNewImage] = useState(false);

  const handleSaveCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!copyDraft.headingLine1.trim()) {
      onNotify('Primary heading is required', 'error');
      return;
    }
    if (!copyDraft.buttonText.trim()) {
      onNotify('Button label is required', 'error');
      return;
    }
    if (!isValidMediaInput(copyDraft.fallbackImageUrl)) {
      onNotify('Fallback image URL must be /... or https://...', 'error');
      return;
    }
    await onSaveBanner(
      {
        ...banner,
        ...copyDraft,
        headingLine1: copyDraft.headingLine1.trim(),
        buttonText: copyDraft.buttonText.trim(),
        buttonLink: copyDraft.buttonLink.trim() || '/menu/',
        fallbackImageUrl: copyDraft.fallbackImageUrl.trim() || '/images/hero-dish-card.jpg',
      },
      'Pure Veg Hero Banner settings updated'
    );
  };

  const openNewImageModal = () => {
    if (banner.images.length >= 20) {
      onNotify('Maximum 20 hero images allowed', 'error');
      return;
    }
    setIsNewImage(true);
    setEditingImage({
      id: `pv-${Date.now()}`,
      url: '',
      public_id: null,
      alt_text: '',
    });
  };

  const handleSaveImageModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImage) return;
    if (!editingImage.url.trim() || !isValidMediaInput(editingImage.url)) {
      onNotify('Please upload a valid image or enter an image URL', 'error');
      return;
    }
    const cleanImg: BannerSlideImage = {
      ...editingImage,
      url: editingImage.url.trim(),
      alt_text: (editingImage.alt_text || '').trim(),
    };
    const nextImages = isNewImage
      ? [...banner.images, cleanImg]
      : banner.images.map((item) => (item.id === cleanImg.id ? cleanImg : item));

    const ok = await onSaveBanner(
      { ...banner, images: nextImages },
      isNewImage ? 'Hero image added' : 'Hero image updated'
    );
    if (ok) {
      setEditingImage(null);
      setIsNewImage(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= banner.images.length) return;
    const nextImages = [...banner.images];
    const [moved] = nextImages.splice(index, 1);
    nextImages.splice(target, 0, moved);
    await onSaveBanner({ ...banner, images: nextImages }, 'Hero image order updated');
  };

  const handleDeleteImage = (img: BannerSlideImage, index: number) => {
    onRequestConfirm({
      title: 'Delete Hero Image',
      message: `Remove image #${index + 1} from the Pure Veg Hero Banner?${
        banner.images.length === 1 ? ' When 0 images remain, the fallback image will display automatically.' : ''
      }`,
      onConfirm: () => {
        const nextImages = banner.images.filter((x) => x.id !== img.id);
        void onSaveBanner({ ...banner, images: nextImages }, 'Hero image removed');
      },
    });
  };

  const handleReplaceTotalSet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const selected = fileList.slice(0, 20);
    if (fileList.length > 20) {
      onNotify('Only the first 20 images can be uploaded at once.', 'error');
    }

    const uploaded: BannerSlideImage[] = [];
    try {
      for (let i = 0; i < selected.length; i++) {
        const file = selected[i];
        setReplacingSetStatus(`Uploading ${i + 1} of ${selected.length}...`);
        const res = await adminApi.uploadToCloudinary(file, 'amol-veg-resto/website');
        uploaded.push({
          id: `pv-${Date.now()}-${i + 1}`,
          url: res.url || res.secure_url,
          public_id: res.public_id || null,
          alt_text: `${banner.headingLine1} — photo ${i + 1}`,
        });
      }
      setReplacingSetStatus('Saving set...');
      await onSaveBanner(
        { ...banner, images: uploaded },
        `Replaced Pure Veg Banner with ${uploaded.length} photo${uploaded.length === 1 ? '' : 's'}`
      );
    } catch (err: any) {
      onNotify(err?.message || 'Failed to replace image set', 'error');
    } finally {
      setReplacingSetStatus(null);
    }
  };

  const handleClearAllImages = () => {
    onRequestConfirm({
      title: 'Clear All Hero Images',
      message: 'Remove all custom hero images? The banner will immediately display the fallback image instead.',
      onConfirm: () => {
        void onSaveBanner({ ...banner, images: [] }, 'Cleared hero images (using fallback image)');
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Text & Fallback Card */}
      <div className="admin-card">
        <div style={{ marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>
            "Pure Veg Dining" Hero Banner Copy & CTA
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
            Controls the split heritage banner on the homepage ("Amol Veg Resto / Pure Veg Dining in Solapur / View Menu").
          </p>
        </div>

        <form onSubmit={handleSaveCopy} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Eyebrow Tagline</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.eyebrow}
                onChange={(e) => setCopyDraft({ ...copyDraft, eyebrow: e.target.value })}
                placeholder="Amol Veg Resto"
                maxLength={80}
              />
            </div>
            <div>
              <label className="admin-form-label">Primary Headline Line 1 *</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.headingLine1}
                onChange={(e) => setCopyDraft({ ...copyDraft, headingLine1: e.target.value })}
                placeholder="Pure Veg Dining"
                maxLength={120}
                required
              />
            </div>
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Headline Line 2 Prefix</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.headingLine2Prefix}
                onChange={(e) => setCopyDraft({ ...copyDraft, headingLine2Prefix: e.target.value })}
                placeholder="in"
                maxLength={40}
              />
            </div>
            <div>
              <label className="admin-form-label">Italic Accent Highlight</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.headingHighlight}
                onChange={(e) => setCopyDraft({ ...copyDraft, headingHighlight: e.target.value })}
                placeholder="Solapur"
                maxLength={80}
              />
            </div>
          </div>

          <div>
            <label className="admin-form-label">Description</label>
            <textarea
              className="admin-form-input"
              rows={2}
              value={copyDraft.description}
              onChange={(e) => setCopyDraft({ ...copyDraft, description: e.target.value })}
              placeholder="A variety of delicious vegetarian dishes, freshly prepared and served with care."
              maxLength={500}
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="admin-form-label">Button Label *</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.buttonText}
                onChange={(e) => setCopyDraft({ ...copyDraft, buttonText: e.target.value })}
                placeholder="View Menu"
                maxLength={80}
                required
              />
            </div>
            <div>
              <label className="admin-form-label">Button Link</label>
              <input
                type="text"
                className="admin-form-input"
                value={copyDraft.buttonLink}
                onChange={(e) => setCopyDraft({ ...copyDraft, buttonLink: e.target.value })}
                placeholder="/menu/"
                maxLength={300}
              />
            </div>
          </div>

          <WebsiteImageField
            label="Fallback Image (Used if all banner images below are removed or fail to load)"
            value={copyDraft.fallbackImageUrl}
            publicId={copyDraft.fallbackPublicId}
            fallbackUrl="/images/hero-dish-card.jpg"
            clearLabel="Reset Default"
            onNotify={onNotify}
            onChange={(nextUrl, nextPublicId) =>
              setCopyDraft({
                ...copyDraft,
                fallbackImageUrl: nextUrl || '/images/hero-dish-card.jpg',
                fallbackPublicId: nextPublicId,
              })
            }
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Banner Copy'}
            </button>
          </div>
        </form>
      </div>

      {/* Hero Images Manager */}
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
              Banner Images ({banner.images.length})
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
              1 image displays statically. 2+ images automatically crossfade with swipe and pagination dots. 0 images falls back cleanly.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              ref={replaceSetInputRef}
              type="file"
              multiple
              accept={ADMIN_IMAGE_ACCEPT}
              onChange={handleReplaceTotalSet}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              disabled={saving || replacingSetStatus !== null}
              onClick={() => replaceSetInputRef.current?.click()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Upload size={15} />
              {replacingSetStatus || 'Replace Total Image Set'}
            </button>
            {banner.images.length > 0 && (
              <button
                type="button"
                className="admin-btn admin-btn-outline"
                disabled={saving || replacingSetStatus !== null}
                onClick={handleClearAllImages}
                style={{ color: '#b91c1c' }}
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={saving || replacingSetStatus !== null}
              onClick={openNewImageModal}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={16} /> Add Image
            </button>
          </div>
        </div>

        {banner.images.length === 0 ? (
          <div
            style={{
              border: '1px dashed #d1d5db',
              borderRadius: '8px',
              padding: '24px',
              textAlign: 'center',
              color: '#6b7280',
            }}
          >
            No custom images configured — currently showing fallback image ({banner.fallbackImageUrl}).
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {banner.images.map((img, idx) => (
              <div
                key={img.id}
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
                  src={optimizeImageUrl(img.url, 240) || banner.fallbackImageUrl}
                  alt={img.alt_text || 'Hero image'}
                  onError={(e) => {
                    e.currentTarget.src = banner.fallbackImageUrl || '/images/hero-dish-card.jpg';
                  }}
                  style={{
                    width: '80px',
                    height: '60px',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    background: '#f8fafc',
                    flexShrink: 0,
                  }}
                />

                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: '#111827' }}>
                    {img.alt_text || `Banner Image #${idx + 1}`}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#6b7280',
                      marginTop: '2px',
                      wordBreak: 'break-all',
                    }}
                  >
                    {img.url}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving || idx === 0}
                    onClick={() => void handleMove(idx, 'up')}
                    title="Move Up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving || idx === banner.images.length - 1}
                    onClick={() => void handleMove(idx, 'down')}
                    title="Move Down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    disabled={saving}
                    onClick={() => {
                      setIsNewImage(false);
                      setEditingImage({ ...img });
                    }}
                  >
                    <Edit2 size={14} /> Replace / Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    disabled={saving}
                    onClick={() => handleDeleteImage(img, idx)}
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

      {/* Add / Edit Single Image Modal */}
      {editingImage && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="admin-modal-title" style={{ margin: 0 }}>
                {isNewImage ? 'Add Banner Image' : 'Edit / Replace Banner Image'}
              </h3>
              <button
                type="button"
                className="admin-btn admin-btn-outline admin-btn-sm"
                onClick={() => {
                  setEditingImage(null);
                  setIsNewImage(false);
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveImageModal} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <WebsiteImageField
                label="Banner Photo"
                required
                value={editingImage.url}
                publicId={editingImage.public_id}
                fallbackUrl={banner.fallbackImageUrl}
                onNotify={onNotify}
                onChange={(nextUrl, nextPublicId) =>
                  setEditingImage({
                    ...editingImage,
                    url: nextUrl,
                    public_id: nextPublicId,
                  })
                }
              />

              <div>
                <label className="admin-form-label">Alt Text (Accessibility & SEO)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editingImage.alt_text}
                  onChange={(e) => setEditingImage({ ...editingImage, alt_text: e.target.value })}
                  placeholder="Describe this dish or dining photo"
                  maxLength={240}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline"
                  onClick={() => {
                    setEditingImage(null);
                    setIsNewImage(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : isNewImage ? 'Add Image' : 'Save Image'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
