import React from 'react';
import { X } from 'lucide-react';
import { ADMIN_IMAGE_ACCEPT } from '../adminApi';
import { optimizeImageUrl } from '../../utils/network';
import { PopularDish, PopularHeader } from './websiteTypes';

export const PopularDishesTab: React.FC<{
  popularDishes: PopularDish[];
  popularHeader: PopularHeader;
  setPopularHeader: React.Dispatch<React.SetStateAction<PopularHeader>>;
  savingPopularHeader: boolean;
  onSavePopularHeader: (e: React.FormEvent) => void;
  showDishPicker: boolean;
  setShowDishPicker: React.Dispatch<React.SetStateAction<boolean>>;
  menuDishes: any[];
  formatMenuDishPrice: (dish: any) => string;
  onPickMenuDish: (dish: any) => void;
  onMovePop: (index: number, direction: 'up' | 'down') => void;
  isEditingPop: PopularDish | null;
  setIsEditingPop: React.Dispatch<React.SetStateAction<PopularDish | null>>;
  savingPopDish: boolean;
  onSavePopularDish: (e: React.FormEvent) => void;
  onDeletePopularDish: (pop: PopularDish) => void;
  uploadProgress: number | null;
  onPopularDishUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({
  popularDishes,
  popularHeader,
  setPopularHeader,
  savingPopularHeader,
  onSavePopularHeader,
  showDishPicker,
  setShowDishPicker,
  menuDishes,
  formatMenuDishPrice,
  onPickMenuDish,
  onMovePop,
  isEditingPop,
  setIsEditingPop,
  savingPopDish,
  onSavePopularDish,
  onDeletePopularDish,
  uploadProgress,
  onPopularDishUpload,
}) => (
  <div>
    {/* Section Heading & Subtitle Customizer */}
    <div
      className="admin-content-card"
      style={{
        background: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '20px',
        marginBottom: '24px',
      }}
    >
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 500, color: '#111827' }}>
          Section Heading & Subtitle
        </h3>
        <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>
          Customize the title and subtitle displayed above the popular dishes on the homepage.
        </p>
      </div>

      <form onSubmit={onSavePopularHeader} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              Title Prefix
            </label>
            <input
              type="text"
              className="admin-input"
              value={popularHeader.prefix}
              onChange={(e) => setPopularHeader({ ...popularHeader, prefix: e.target.value })}
              placeholder="Enter title prefix"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
              Title Highlight (Accent Orange)
            </label>
            <input
              type="text"
              className="admin-input"
              value={popularHeader.highlight}
              onChange={(e) => setPopularHeader({ ...popularHeader, highlight: e.target.value })}
              placeholder="Enter title highlight"
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
            Section Subtitle
          </label>
          <input
            type="text"
            className="admin-input"
            value={popularHeader.subtitle}
            onChange={(e) => setPopularHeader({ ...popularHeader, subtitle: e.target.value })}
            placeholder="Enter section subtitle"
          />
        </div>

        {/* Live Preview Box */}
        <div
          style={{
            padding: '20px',
            background: 'var(--color-cream-card, #fdfaf5)',
            borderRadius: '6px',
            border: '1px dashed #d1d5db',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#9ca3af',
              display: 'block',
              marginBottom: '8px',
              fontWeight: 500,
            }}
          >
            Live Homepage Header Preview
          </span>
          <h2
            style={{
              fontFamily: 'Questrial, sans-serif',
              fontSize: '32px',
              fontWeight: 400,
              margin: '0 0 8px',
              color: '#1a1815',
              lineHeight: 1.12,
            }}
          >
            {popularHeader.prefix ? `${popularHeader.prefix} ` : ''}
            <span style={{ color: '#d4561a' }}>{popularHeader.highlight}</span>
          </h2>
          <p
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontSize: '16px',
              fontWeight: 400,
              letterSpacing: '0em',
              color: '#6b7280',
              margin: 0,
            }}
          >
            {popularHeader.subtitle}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            disabled={savingPopularHeader}
          >
            {savingPopularHeader ? 'Saving...' : 'Save Section Header'}
          </button>
        </div>
      </form>
    </div>

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
      <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
        Feature up to 12 popular dishes directly on the homepage carousel.
      </p>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          className="admin-btn admin-btn-outline"
          disabled={popularDishes.length >= 12}
          onClick={() => setShowDishPicker(true)}
        >
          + Add from Menu Dish
        </button>
        <button
          className="admin-btn admin-btn-primary"
          disabled={popularDishes.length >= 12}
          onClick={() =>
            setIsEditingPop({
              id: `new_${Date.now()}`,
              title: '',
              description: '',
              price: '',
              image_url: '',
              is_visible: 1,
              sort_order: popularDishes.length + 1,
            })
          }
        >
          + Custom Dish
        </button>
      </div>
    </div>

    {popularDishes.length === 0 ? (
      <div className="admin-empty-state">
        <p>No popular dishes added yet.</p>
        <button className="admin-btn admin-btn-primary" onClick={() => setShowDishPicker(true)}>
          Pick a Dish from Menu
        </button>
      </div>
    ) : (
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>Order</th>
              <th style={{ width: '80px' }}>Image</th>
              <th>Title & Description</th>
              <th>Price</th>
              <th>Visible</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {popularDishes.map((dish, index) => (
              <tr key={dish.id}>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <button
                      className="admin-btn-icon"
                      disabled={index === 0}
                      onClick={() => onMovePop(index, 'up')}
                      title="Move Up"
                    >
                      ▲
                    </button>
                    <button
                      className="admin-btn-icon"
                      disabled={index === popularDishes.length - 1}
                      onClick={() => onMovePop(index, 'down')}
                      title="Move Down"
                    >
                      ▼
                    </button>
                  </div>
                </td>
                <td>
                  {dish.image_url ? (
                    <img
                      src={optimizeImageUrl(dish.image_url, 200)}
                      alt={dish.title}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                  ) : (
                    <div style={{ width: '60px', height: '60px', background: '#eee', borderRadius: '6px' }} />
                  )}
                </td>
                <td>
                  <strong>{dish.title}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#666' }}>{dish.description}</p>
                </td>
                <td>
                  <span style={{ fontWeight: 'bold', color: 'var(--admin-primary-action)' }}>{dish.price}</span>
                </td>
                <td>
                  <span className={`admin-badge ${dish.is_visible ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                    {dish.is_visible ? 'Visible' : 'Hidden'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '8px' }}>
                    <button className="admin-btn admin-btn-outline" onClick={() => setIsEditingPop(dish)}>
                      Edit
                    </button>
                    <button className="admin-btn admin-btn-danger" onClick={() => onDeletePopularDish(dish)}>
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    {/* Dish Picker Modal */}
    {showDishPicker && (
      <div className="admin-modal-backdrop">
        <div className="admin-modal" style={{ maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
          <div className="admin-modal-header">
            <h3 className="admin-modal-title">Select Dish from Menu</h3>
            <button className="admin-close-btn" onClick={() => setShowDishPicker(false)}>
              <X size={18} />
            </button>
          </div>
          <div style={{ padding: '16px 0' }}>
            <p style={{ fontSize: '13px', color: '#666', marginBottom: '12px' }}>
              Click any menu dish to feature it on the homepage:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {menuDishes.map((dish) => (
                <div
                  key={dish.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px',
                    border: '1px solid var(--admin-border)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: '#fff',
                  }}
                  onClick={() => onPickMenuDish(dish)}
                >
                  {dish.images?.[0]?.url ? (
                    <img
                      src={optimizeImageUrl(dish.images[0].url, 160)}
                      alt={dish.name}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  ) : (
                    <div style={{ width: '48px', height: '48px', background: 'var(--admin-surface-subtle)', borderRadius: '4px' }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: '14px', color: 'var(--admin-text-main)' }}>{dish.name}</strong>
                    <div style={{ fontSize: '12px', color: '#888' }}>
                      {formatMenuDishPrice(dish) || (dish.price_type === 'single' ? 'Price not set' : 'Variants')}
                    </div>
                  </div>
                  <button className="admin-btn admin-btn-outline" style={{ padding: '4px 10px', fontSize: '12px' }}>
                    Select
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Edit Popular Dish Modal */}
    {isEditingPop && (
      <div className="admin-modal-backdrop">
        <div className="admin-modal" style={{ maxWidth: '520px' }}>
          <div className="admin-modal-header">
            <h3 className="admin-modal-title">
              {isEditingPop.id.startsWith('new_') ? 'Add Popular Dish' : 'Edit Popular Dish'}
            </h3>
            <button className="admin-close-btn" onClick={() => setIsEditingPop(null)}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={onSavePopularDish} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label className="admin-form-label">Dish Title *</label>
              <input
                type="text"
                className="admin-form-input"
                value={isEditingPop.title}
                onChange={(e) => setIsEditingPop({ ...isEditingPop, title: e.target.value })}
                placeholder="Enter dish title"
                required
              />
            </div>

            <div>
              <label className="admin-form-label">Description / Tagline</label>
              <textarea
                className="admin-form-input"
                rows={2}
                value={isEditingPop.description}
                onChange={(e) => setIsEditingPop({ ...isEditingPop, description: e.target.value })}
                placeholder="Enter description"
              />
            </div>

            <div className="admin-grid-2">
              <div>
                <label className="admin-form-label">Display Price *</label>
                <input
                  type="text"
                  className="admin-form-input"
                  placeholder="Enter the amount"
                  value={isEditingPop.price}
                  onChange={(e) => setIsEditingPop({ ...isEditingPop, price: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="admin-form-label">Visibility</label>
                <select
                  className="admin-form-input"
                  value={isEditingPop.is_visible}
                  onChange={(e) => setIsEditingPop({ ...isEditingPop, is_visible: Number(e.target.value) })}
                >
                  <option value={1}>Visible</option>
                  <option value={0}>Hidden</option>
                </select>
              </div>
            </div>

            <div>
              <label className="admin-form-label">Dish Photo URL or Upload</label>
              <input
                type="text"
                className="admin-form-input"
                style={{ marginBottom: '8px' }}
                placeholder="Enter image URL"
                value={isEditingPop.image_url}
                onChange={(e) => setIsEditingPop({ ...isEditingPop, image_url: e.target.value })}
              />
              {isEditingPop.image_url ? (
                <div style={{ position: 'relative', width: '100%', height: '140px', marginBottom: '8px' }}>
                  <img
                    src={optimizeImageUrl(isEditingPop.image_url, 640)}
                    alt="Preview"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger"
                    style={{ position: 'absolute', top: '8px', right: '8px', padding: '4px 8px', fontSize: '11px' }}
                    onClick={() => setIsEditingPop({ ...isEditingPop, image_url: '', image_public_id: '' })}
                  >
                    Remove Photo
                  </button>
                </div>
              ) : null}
              <input
                type="file"
                accept={ADMIN_IMAGE_ACCEPT}
                onChange={onPopularDishUpload}
                style={{ fontSize: '13px' }}
              />
              {uploadProgress !== null && (
                <div style={{ marginTop: '6px' }}>
                  <div style={{ height: '6px', background: '#eee', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${uploadProgress}%`, background: 'var(--admin-primary-action)' }} />
                  </div>
                  <span style={{ fontSize: '12px', color: '#666' }}>Uploading {uploadProgress}%...</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <button type="button" className="admin-btn admin-btn-outline" disabled={savingPopDish} onClick={() => setIsEditingPop(null)}>
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={savingPopDish}>
                {savingPopDish ? 'Saving...' : 'Save Popular Dish'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </div>
);
