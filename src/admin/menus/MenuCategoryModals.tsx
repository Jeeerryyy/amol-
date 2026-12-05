import React from 'react';

interface MenuCategoryModalsProps {
  isCatModalOpen: boolean;
  catForm: { id?: string; name: string; description: string; visible: boolean };
  setCatForm: React.Dispatch<
    React.SetStateAction<{ id?: string; name: string; description: string; visible: boolean }>
  >;
  isSaving?: boolean;
  onCloseCatModal: () => void;
  onSaveCategory: () => void;
  deleteCatChoice: { catId: string; dishCount: number } | null;
  categories: any[];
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
  onCloseCatModal,
  onSaveCategory,
  deleteCatChoice,
  categories,
  reassignTargetCat,
  setReassignTargetCat,
  onConfirmCategoryChoice,
  onCancelDeleteChoice,
}) => (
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
