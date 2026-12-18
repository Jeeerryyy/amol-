import React from 'react';
import { Upload } from 'lucide-react';
import { ADMIN_IMAGE_ACCEPT } from '../adminApi';
import {
  DEFAULT_MENU_TABS,
  AssignableMenuTabId,
  MenuTabCatalogItem,
} from '../../../menuTabs.config.js';

type CategoryFormState = {
  id?: string;
  name: string;
  description: string;
  group_id: AssignableMenuTabId;
  visible: boolean;
  image_url?: string;
  image_public_id?: string | null;
};

interface MenuCategoryModalsProps {
  isCatModalOpen: boolean;
  catForm: CategoryFormState;
  setCatForm: React.Dispatch<React.SetStateAction<CategoryFormState>>;
  isSaving?: boolean;
  uploadingCatImage?: boolean;
  onCatImageFileChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCloseCatModal: () => void;
  onSaveCategory: () => void;
  deleteCatChoice: { catId: string; dishCount: number } | null;
  categories: any[];
  menuTabs?: MenuTabCatalogItem[];
  reassignTargetCat: string;
  setReassignTargetCat: (val: string) => void;
  onConfirmCategoryChoice: (deleteDishesToo: boolean) => void;
  onCancelDeleteChoice: () => void;
}

export const MenuCategoryModals: React.FC<MenuCategoryModalsProps> = ({
  isCatModalOpen,
  catForm,
  setCatForm,
  isSaving = false,
  uploadingCatImage = false,
  onCatImageFileChange,
  onCloseCatModal,
  onSaveCategory,
  deleteCatChoice,
  categories,
  menuTabs = DEFAULT_MENU_TABS,
  reassignTargetCat,
  setReassignTargetCat,
  onConfirmCategoryChoice,
  onCancelDeleteChoice,
}) => {
  const assignableTabOptions = menuTabs
    .filter((t) => t.kind !== 'all' && t.id !== 'all')
    .map((t) => ({ id: t.id, label: t.label }));
  const fallbackTabId = assignableTabOptions[0]?.id || 'main_course';

  return (
  <>
    {isCatModalOpen && (
      <div className="admin-modal-backdrop" onClick={onCloseCatModal}>
        <div className="admin-modal-content" onClick={(e) => e.stopPropagation()}>
          <h2 style={{ fontSize: '18px', fontWeight: 500, marginTop: 0 }}>
            {catForm.id ? 'Edit Category' : 'Add Shared Category'}
          </h2>

          <div className="admin-form-group">
            <label className="admin-label">Category Name *</label>
            <input
              type="text"
              className="admin-input"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="Enter category name"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label" htmlFor="admin-category-tab-select">
              Main Menu Tab *
            </label>
            <select
              id="admin-category-tab-select"
              className="admin-select"
              value={
                assignableTabOptions.some((t) => t.id === catForm.group_id)
                  ? catForm.group_id
                  : fallbackTabId
              }
              onChange={(e) =>
                setCatForm({ ...catForm, group_id: e.target.value as AssignableMenuTabId })
              }
            >
              {assignableTabOptions.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Description (Optional)</label>
            <input
              type="text"
              className="admin-input"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              placeholder="Enter description"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Category Image (Cloudinary / URL)</label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
              <img
                src={catForm.image_url || '/images/dish-placeholder.svg'}
                alt={catForm.name || 'Category preview'}
                onError={(e) => {
                  e.currentTarget.src = '/images/dish-placeholder.svg';
                }}
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: '1px solid var(--admin-border)',
                  flexShrink: 0,
                  backgroundColor: '#F8EFE4',
                }}
              />
              <input
                type="text"
                className="admin-input"
                value={catForm.image_url || ''}
                onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value, image_public_id: null })}
                placeholder="/images/dish-placeholder.svg or https://res.cloudinary.com/..."
                style={{ flex: 1 }}
              />
              {onCatImageFileChange && (
                <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <Upload size={13} />
                  <span>{uploadingCatImage ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept={ADMIN_IMAGE_ACCEPT}
                    style={{ display: 'none' }}
                    disabled={uploadingCatImage}
                    onChange={onCatImageFileChange}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="admin-form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={catForm.visible}
                onChange={(e) => setCatForm({ ...catForm, visible: e.target.checked })}
              />
              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>Visible in Menus</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
            <button type="button" className="admin-btn admin-btn-secondary" disabled={isSaving} onClick={onCloseCatModal}>
              Cancel
            </button>
            <button type="button" className="admin-btn admin-btn-primary" disabled={isSaving} onClick={onSaveCategory}>
              {isSaving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </div>
      </div>
    )}

    {deleteCatChoice && (
      <div className="admin-modal-backdrop">
        <div className="admin-modal-content">
          <h2 style={{ color: 'var(--admin-danger)', marginTop: 0, fontWeight: 500 }}>
            Category Has Active Dishes
          </h2>
          <p style={{ color: 'var(--admin-text-muted)', lineHeight: 1.5 }}>
            This category currently contains <strong>{deleteCatChoice.dishCount}</strong> dishes. How would you like to handle them?
          </p>

          <div className="admin-form-group">
            <label className="admin-label">Option A: Reassign dishes to another category:</label>
            <select
              className="admin-select"
              value={reassignTargetCat}
              onChange={(e) => setReassignTargetCat(e.target.value)}
            >
              <option value="" disabled hidden>
                Select category
              </option>
              {categories
                .filter((c) => c.id !== deleteCatChoice.catId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: '10px' }}
              disabled={isSaving}
              onClick={() => onConfirmCategoryChoice(false)}
            >
              Reassign Dishes & Delete Category
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '16px', marginTop: '16px' }}>
            <label className="admin-label" style={{ color: 'var(--admin-danger)' }}>
              Option B: Delete category and all its dishes:
            </label>
            <button
              type="button"
              className="admin-btn admin-btn-danger"
              disabled={isSaving}
              onClick={() => onConfirmCategoryChoice(true)}
            >
              Delete Category AND All Dishes
            </button>
          </div>

          <div style={{ marginTop: '20px', textAlign: 'right' }}>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={onCancelDeleteChoice}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
};
