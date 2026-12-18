import React, { useState } from 'react';
import { Trash2, Upload, X, Link as LinkIcon } from 'lucide-react';
import { ADMIN_IMAGE_ACCEPT } from '../adminApi';
import { MasterIngredientItem, MasterTagItem, MenuIngredientsPicker } from './MenuIngredientsPicker';
import {
  DEFAULT_MENU_TABS,
  MenuTabCatalogItem,
  normalizeCategoryGroupId,
} from '../../../menuTabs.config.js';

interface MenuDishModalProps {
  isOpen: boolean;
  editingDish: any | null;
  dishForm: any;
  setDishForm: React.Dispatch<React.SetStateAction<any>>;
  categories: any[];
  menuTabs?: MenuTabCatalogItem[];
  masterIngredients?: MasterIngredientItem[];
  onCreateCustomIngredient?: (name: string, groupName: string) => Promise<MasterIngredientItem | null>;
  masterTags?: MasterTagItem[];
  onCreateCustomTag?: (name: string) => Promise<MasterTagItem | null>;
  mainIngredientSuggestions?: string[];
  dishImagesMode?: 'off' | 'selected' | 'all';
  pricingSettings: { markup: number; rounding: number };
  previewSpecialPrice: number;
  uploadingImage: boolean;
  uploadProgress: number;
  uploadingVideo?: boolean;
  isSaving?: boolean;
  onImageFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDishVideoFileChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddImageUrl?: (url: string) => void;
  onRemoveImage: (idx: number) => void;
  onClose: () => void;
  onSave: () => void;
}

export const MenuDishModal: React.FC<MenuDishModalProps> = ({
  isOpen,
  editingDish,
  dishForm,
  setDishForm,
  categories,
  menuTabs = DEFAULT_MENU_TABS,
  masterIngredients = [],
  onCreateCustomIngredient,
  masterTags = [],
  onCreateCustomTag,
  mainIngredientSuggestions = [],
  dishImagesMode = 'off',
  pricingSettings,
  previewSpecialPrice,
  uploadingImage,
  uploadProgress,
  uploadingVideo = false,
  isSaving = false,
  onImageFileChange,
  onDishVideoFileChange,
  onAddImageUrl,
  onRemoveImage,
  onClose,
  onSave,
}) => {
  const [imageUrlInput, setImageUrlInput] = useState('');
  if (!isOpen) return null;

  const calcVariantAutoSpecial = (baseVal: number) =>
    Math.round((baseVal * (1 + pricingSettings.markup / 100)) / pricingSettings.rounding) * pricingSettings.rounding;

  const formatVariantRangeLabel = (useSpecial: boolean) => {
    const vals = (dishForm.variants || [])
      .map((v: any) => {
        if (!useSpecial || dishForm.scope === 'special_only') return Number(v.base_price) || 0;
        if (v.special_price_override !== null && v.special_price_override !== '' && v.special_price_override !== undefined) {
          return Number(v.special_price_override);
        }
        return calcVariantAutoSpecial(Number(v.base_price) || 0);
      })
      .filter((n: number) => Number.isFinite(n) && n > 0);
    if (vals.length === 0) return 'Add variant prices';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return min === max ? `₹ ${min}` : `₹ ${min} – ₹ ${max}`;
  };

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <div className="admin-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="admin-drawer-header">
          <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0 }}>
            {editingDish ? `Edit "${editingDish.name}"` : 'Create New Dish'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-drawer-body">
          <div className="admin-form-group">
            <label className="admin-label">Dish Name *</label>
            <input
              type="text"
              required
              className="admin-input"
              value={dishForm.name}
              onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
              placeholder="Enter dish name"
            />
          </div>

          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label className="admin-label">Category *</label>
              <select
                className="admin-select"
                value={dishForm.category_id}
                onChange={(e) => setDishForm({ ...dishForm, category_id: e.target.value })}
              >
                <option value="" disabled hidden>
                  Select category
                </option>
                {(() => {
                  const assignableTabs = menuTabs.filter((t) => t.kind !== 'all' && t.id !== 'all');
                  const assignableIds = assignableTabs.map((t) => t.id);
                  return assignableTabs.map((tab) => {
                    const tabCats = categories.filter(
                      (c) =>
                        normalizeCategoryGroupId(c.group_id, c.name || c.id, assignableIds) ===
                        tab.id
                    );
                    if (tabCats.length === 0) return null;
                    return (
                      <optgroup key={tab.id} label={tab.label}>
                        {tabCats.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  });
                })()}
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Menu Scope</label>
              <select
                className="admin-select"
                value={dishForm.scope}
                onChange={(e) => setDishForm({ ...dishForm, scope: e.target.value })}
              >
                <option value="both">Both Menus</option>
                <option value="special_only">Special Menu Only</option>
              </select>
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Description</label>
            <textarea
              className="admin-textarea"
              value={dishForm.description}
              onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
              placeholder="Enter description"
            />
          </div>

          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label className="admin-label">Serving Note</label>
              <input
                type="text"
                className="admin-input"
                value={dishForm.serving_note || ''}
                onChange={(e) => setDishForm({ ...dishForm, serving_note: e.target.value })}
                placeholder="Enter serving note"
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Spice Level</label>
              <select
                className="admin-select"
                value={dishForm.spice_level || 'none'}
                onChange={(e) => {
                  const nextSpice = e.target.value;
                  const existingTags = Array.isArray(dishForm.tags)
                    ? dishForm.tags.filter((t: string) => String(t).trim().toLowerCase() !== 'veg')
                    : [];
                  const hasSpicy = existingTags.some((t: string) => String(t).trim().toLowerCase() === 'spicy');
                  let nextTags = existingTags;
                  if ((nextSpice === 'spicy' || nextSpice === 'extra_spicy') && !hasSpicy) {
                    nextTags = [...existingTags, 'Spicy'];
                  } else if (nextSpice !== 'spicy' && nextSpice !== 'extra_spicy' && hasSpicy) {
                    nextTags = existingTags.filter((t: string) => String(t).trim().toLowerCase() !== 'spicy');
                  }
                  setDishForm({ ...dishForm, spice_level: nextSpice, tags: nextTags });
                }}
              >
                <option value="none">None / Neutral</option>
                <option value="mild">Mild</option>
                <option value="medium">Medium</option>
                <option value="spicy">Spicy</option>
                <option value="extra_spicy">Extra Spicy</option>
              </select>
            </div>
          </div>

          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label className="admin-label">Gravy / Style</label>
              <select
                className="admin-select"
                aria-label="Gravy / Style"
                value={dishForm.gravy_type || 'none'}
                onChange={(e) => setDishForm({ ...dishForm, gravy_type: e.target.value })}
              >
                <option value="none">Not Applicable (Bread / Drink / Sweet)</option>
                <option value="gravy">Gravy</option>
                <option value="dry">Dry</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Main Ingredient</label>
              <input
                type="text"
                list="admin-main-ingredient-options"
                className="admin-input"
                aria-label="Main Ingredient"
                value={dishForm.main_ingredient || ''}
                onChange={(e) => setDishForm({ ...dishForm, main_ingredient: e.target.value })}
                placeholder="e.g. Paneer, Potato, Cashew (Kaju), Mixed Veg"
              />
              <datalist id="admin-main-ingredient-options">
                {mainIngredientSuggestions.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Pricing Type</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="price_type"
                  checked={dishForm.price_type === 'single'}
                  onChange={() => setDishForm({ ...dishForm, price_type: 'single' })}
                />
                <span>Single Price</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="price_type"
                  checked={dishForm.price_type === 'variants'}
                  onChange={() => setDishForm({ ...dishForm, price_type: 'variants' })}
                />
                <span>Variants (multiple sizes/portions)</span>
              </label>
            </div>
          </div>

          {dishForm.price_type === 'single' ? (
            <div
              style={{
                background: 'var(--admin-surface-subtle)',
                padding: '16px',
                borderRadius: '12px',
                marginBottom: '18px',
              }}
            >
              <div className="admin-grid-2">
                <div>
                  <label className="admin-label">
                    {dishForm.scope === 'special_only' ? 'Special Price (₹)' : 'Base Price (₹)'}
                  </label>
                  <input
                    type="number"
                    className="admin-input"
                    value={dishForm.base_price ?? ''}
                    onChange={(e) =>
                      setDishForm({
                        ...dishForm,
                        base_price: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    placeholder="Enter the amount"
                  />
                </div>

                {dishForm.scope !== 'special_only' && (
                  <div>
                    <label className="admin-label">
                      Special Menu Price (₹)
                      {dishForm.special_price_override !== null && (
                        <button
                          type="button"
                          onClick={() => setDishForm({ ...dishForm, special_price_override: null })}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--admin-accent)',
                            fontSize: '11px',
                            cursor: 'pointer',
                            marginLeft: '6px',
                          }}
                        >
                          Reset to auto
                        </button>
                      )}
                    </label>
                    <input
                      type="number"
                      className="admin-input"
                      value={
                        dishForm.special_price_override !== null
                          ? dishForm.special_price_override
                          : previewSpecialPrice
                      }
                      onChange={(e) =>
                        setDishForm({
                          ...dishForm,
                          special_price_override:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Enter the amount"
                    />
                  </div>
                )}
              </div>
              {dishForm.scope !== 'special_only' && (
                <div className="admin-hint">
                  Auto calculated with +{pricingSettings.markup}% markup & step ₹{pricingSettings.rounding}.
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                background: 'var(--admin-surface-subtle)',
                padding: '16px',
                borderRadius: '12px',
                marginBottom: '18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>Variants Configuration</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() =>
                    setDishForm({
                      ...dishForm,
                      variants: [
                        ...dishForm.variants,
                        { label: '', base_price: '' as any, special_price_override: null },
                      ],
                    })
                  }
                >
                  + Add Variant
                </button>
              </div>

              {dishForm.variants?.map((v: any, vIdx: number) => {
                return (
                  <div
                    key={vIdx}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                      alignItems: 'center',
                      marginBottom: '10px',
                      paddingBottom: '10px',
                      borderBottom: '1px solid var(--admin-border)',
                    }}
                  >
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Enter variant label"
                      value={v.label}
                      onChange={(e) => {
                        const updated = [...dishForm.variants];
                        updated[vIdx] = { ...updated[vIdx], label: e.target.value };
                        setDishForm({ ...dishForm, variants: updated });
                      }}
                      style={{ flex: '1 1 120px' }}
                    />
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="Enter the amount"
                      value={v.base_price ?? ''}
                      onChange={(e) => {
                        const updated = [...dishForm.variants];
                        updated[vIdx] = {
                          ...updated[vIdx],
                          base_price: e.target.value === '' ? '' : Number(e.target.value),
                        };
                        setDishForm({ ...dishForm, variants: updated });
                      }}
                      style={{ flex: '0 1 96px', minWidth: '88px' }}
                    />
                    {dishForm.scope !== 'special_only' && (
                      <input
                        type="number"
                        className="admin-input"
                        title="Optional override (leave blank for automatic markup price)"
                        placeholder="Enter special price"
                        value={v.special_price_override ?? ''}
                        onChange={(e) => {
                          const updated = [...dishForm.variants];
                          updated[vIdx] = {
                            ...updated[vIdx],
                            special_price_override: e.target.value === '' ? null : Number(e.target.value),
                          };
                          setDishForm({ ...dishForm, variants: updated });
                        }}
                        style={{ flex: '0 1 110px', minWidth: '96px' }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const updated = dishForm.variants.filter((_: any, i: number) => i !== vIdx);
                        setDishForm({ ...dishForm, variants: updated });
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--admin-danger)',
                        cursor: 'pointer',
                      }}
                      title="Remove variant"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <MenuIngredientsPicker
            selectedIngredients={Array.isArray(dishForm.ingredients) ? dishForm.ingredients : []}
            onChangeIngredients={(ingredients) => setDishForm({ ...dishForm, ingredients })}
            ingredientNote={dishForm.ingredient_note || ''}
            onChangeIngredientNote={(ingredient_note) => setDishForm({ ...dishForm, ingredient_note })}
            tags={Array.isArray(dishForm.tags) ? dishForm.tags : []}
            onChangeTags={(tags) => {
              const hasSpicy = tags.some((t) => String(t).trim().toLowerCase() === 'spicy');
              let nextSpice = dishForm.spice_level || 'none';
              if (hasSpicy && (nextSpice === 'none' || nextSpice === 'mild')) {
                nextSpice = 'spicy';
              } else if (!hasSpicy && (nextSpice === 'spicy' || nextSpice === 'extra_spicy')) {
                nextSpice = 'medium';
              }
              setDishForm({ ...dishForm, tags, spice_level: nextSpice });
            }}
            masterIngredients={masterIngredients}
            onCreateCustomIngredient={
              onCreateCustomIngredient || (async () => null)
            }
            masterTags={masterTags}
            onCreateCustomTag={onCreateCustomTag}
          />

          <div className="admin-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
              <label className="admin-label" style={{ marginBottom: 0 }}>
                Dish Images ({dishForm.images.length}/5)
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  padding: '4px 10px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: dishForm.show_image ? 'var(--ds-accent-soft, #FDF0E3)' : 'var(--admin-surface-subtle)',
                  border: dishForm.show_image ? '1px solid rgba(245, 130, 32, 0.45)' : '1px solid var(--admin-border)',
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(dishForm.show_image)}
                  onChange={(e) => setDishForm({ ...dishForm, show_image: e.target.checked ? 1 : 0 })}
                  style={{ accentColor: 'var(--admin-accent)' }}
                />
                <span>Show photo for this dish on menu</span>
              </label>
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', marginBottom: '8px' }}>
              {dishImagesMode === 'off'
                ? 'Master photo display is currently Off (turning on Selected Dishes or All Dishes makes photos appear).'
                : dishImagesMode === 'selected'
                  ? 'Selected Dishes mode is active — check this box to display this item’s photo on card & modal.'
                  : 'All Dishes mode is active — all dishes currently show their saved photos.'}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {dishForm.images.map((img: any, i: number) => (
                <div
                  key={i}
                  style={{
                    position: 'relative',
                    width: '74px',
                    height: '74px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: i === 0 ? '2px solid var(--admin-accent)' : '1px solid var(--admin-border)',
                  }}
                >
                  <img
                    src={img.url}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      backgroundColor: '#F8EFE4',
                    }}
                  />
                  {i === 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: 'var(--admin-accent)',
                        color: '#fff',
                        fontSize: '9px',
                        textAlign: 'center',
                        fontWeight: 500,
                      }}
                    >
                      COVER
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveImage(i)}
                    style={{
                      position: 'absolute',
                      top: '2px',
                      right: '2px',
                      background: 'rgba(0,0,0,0.6)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '50%',
                      width: '18px',
                      height: '18px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              {dishForm.images.length < 5 && (
                <label
                  style={{
                    width: '74px',
                    height: '74px',
                    border: '1.5px dashed var(--admin-border)',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--admin-text-dim)',
                    fontSize: '11px',
                  }}
                >
                  <Upload size={18} />
                  <span>{uploadingImage ? `${uploadProgress}%` : 'Upload'}</span>
                  <input
                    type="file"
                    accept={ADMIN_IMAGE_ACCEPT}
                    style={{ display: 'none' }}
                    onChange={onImageFileChange}
                  />
                </label>
              )}
            </div>
            {dishForm.images.length < 5 && onAddImageUrl && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <LinkIcon
                    size={14}
                    style={{
                      position: 'absolute',
                      left: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--admin-text-dim)',
                    }}
                  />
                  <input
                    type="text"
                    className="admin-input"
                    style={{ paddingLeft: '32px', minHeight: '36px', fontSize: '13px' }}
                    placeholder="Enter image URL"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => {
                    if (!imageUrlInput.trim()) return;
                    onAddImageUrl(imageUrlInput);
                    setImageUrlInput('');
                  }}
                >
                  Add URL
                </button>
              </div>
            )}
          </div>

          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label className="admin-label">Dietary Tags</label>
              <label
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', marginBottom: '6px' }}
              >
                <input
                  type="checkbox"
                  checked={dishForm.tags?.includes('veg')}
                  onChange={(e) => {
                    const tags = e.target.checked
                      ? [...(dishForm.tags || []), 'veg']
                      : (dishForm.tags || []).filter((t: string) => t !== 'veg');
                    setDishForm({ ...dishForm, tags });
                  }}
                />
                <span>100% Pure Veg</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <input
                  type="checkbox"
                  checked={dishForm.tags?.includes('jain')}
                  onChange={(e) => {
                    const tags = e.target.checked
                      ? [...(dishForm.tags || []), 'jain']
                      : (dishForm.tags || []).filter((t: string) => t !== 'jain');
                    setDishForm({ ...dishForm, tags });
                  }}
                />
                <span>Jain Available</span>
              </label>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Badges</label>
              {["Chef's Special", 'Best Seller', 'New'].map((badge) => (
                <label
                  key={badge}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', marginBottom: '4px' }}
                >
                  <input
                    type="checkbox"
                    checked={dishForm.badges?.includes(badge)}
                    onChange={(e) => {
                      const badges = e.target.checked
                        ? [...(dishForm.badges || []), badge]
                        : (dishForm.badges || []).filter((b: string) => b !== badge);
                      setDishForm({ ...dishForm, badges });
                    }}
                  />
                  <span>{badge}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="admin-grid-2" style={{ marginTop: '12px' }}>
            <div className="admin-form-group">
              <label className="admin-label">Order Link Override (Optional)</label>
              <input
                type="url"
                className="admin-input"
                placeholder="Enter destination URL"
                value={dishForm.order_url || ''}
                onChange={(e) => setDishForm({ ...dishForm, order_url: e.target.value })}
              />
              <small style={{ color: 'var(--admin-text-muted)', fontSize: '11.5px', display: 'block', marginTop: '4px' }}>
                Direct ordering link shown inside this dish modal when provided.
              </small>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Dish Video URL (Optional)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  className="admin-input"
                  placeholder="Enter video URL"
                  value={dishForm.video_url || ''}
                  onChange={(e) => setDishForm({ ...dishForm, video_url: e.target.value })}
                />
                {onDishVideoFileChange && (
                  <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <Upload size={13} />
                    <span>{uploadingVideo ? 'Uploading...' : 'Video'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      style={{ display: 'none' }}
                      disabled={uploadingVideo}
                      onChange={onDishVideoFileChange}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px', borderTop: '1px solid var(--admin-border)', paddingTop: '16px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--admin-text-dim)',
                textTransform: 'uppercase',
              }}
            >
              Live Card Preview (Main vs Special)
            </span>
            <div className="admin-grid-2" style={{ marginTop: '10px' }}>
              <div
                style={{
                  background: 'var(--admin-surface-subtle)',
                  padding: '12px',
                  borderRadius: 'var(--admin-radius-sm)',
                  border: '1px solid var(--admin-border)',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--admin-text-muted)', marginBottom: '4px' }}>
                  MAIN MENU
                </div>
                <div style={{ fontWeight: 500, fontSize: '13.5px' }}>{dishForm.name || 'Dish Name'}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--admin-text-main)', marginTop: '2px' }}>
                  {dishForm.scope === 'special_only'
                    ? 'Not in Main'
                    : dishForm.price_type === 'variants'
                    ? formatVariantRangeLabel(false)
                    : dishForm.base_price
                    ? `₹ ${dishForm.base_price}`
                    : '—'}
                </div>
              </div>

              <div
                style={{
                  background: 'var(--admin-surface-subtle)',
                  padding: '12px',
                  borderRadius: 'var(--admin-radius-sm)',
                  border: '1px solid var(--admin-border)',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--admin-accent)', marginBottom: '4px' }}>
                  SPECIAL MENU
                </div>
                <div style={{ fontWeight: 500, fontSize: '13.5px' }}>{dishForm.name || 'Dish Name'}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--admin-accent)', fontWeight: 500, marginTop: '2px' }}>
                  {dishForm.price_type === 'variants'
                    ? formatVariantRangeLabel(true)
                    : previewSpecialPrice > 0
                    ? `₹ ${previewSpecialPrice}`
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-drawer-footer">
          <button type="button" className="admin-btn admin-btn-secondary" disabled={isSaving} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="admin-btn admin-btn-primary" disabled={isSaving || uploadingImage} onClick={onSave}>
            {isSaving ? 'Saving...' : editingDish ? 'Save Changes' : 'Create Dish'}
          </button>
        </div>
      </div>
    </div>
  );
};
