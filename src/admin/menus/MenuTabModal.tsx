import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Layers, Trash2, X } from 'lucide-react';
import {
  getMenuTabIconSvg,
  MENU_TAB_ICON_OPTIONS,
  MenuTabCatalogItem,
  MenuTabKind,
  normalizeCategoryGroupId,
} from '../../../menuTabs.config.js';

export interface MenuTabSavePayload {
  label: string;
  description: string;
  icon: string;
  kind: MenuTabKind;
  category_ids?: string[];
}

export interface DeleteTabState {
  tab: MenuTabCatalogItem;
  assignedCategories: any[];
}

interface MenuTabModalProps {
  isOpen: boolean;
  editingTab: MenuTabCatalogItem | null;
  existingTabs: MenuTabCatalogItem[];
  categories: any[];
  dishes: any[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: MenuTabSavePayload) => Promise<void> | void;
  deleteState: DeleteTabState | null;
  reassignToTabId: string;
  setReassignToTabId: (id: string) => void;
  onConfirmDelete: () => Promise<void> | void;
  onCancelDelete: () => void;
}

export const MenuTabModal: React.FC<MenuTabModalProps> = ({
  isOpen,
  editingTab,
  existingTabs,
  categories,
  dishes,
  isSaving,
  onClose,
  onSave,
  deleteState,
  reassignToTabId,
  setReassignToTabId,
  onConfirmDelete,
  onCancelDelete,
}) => {
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('utensils');
  const [kind, setKind] = useState<MenuTabKind>('group');
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [catSearch, setCatSearch] = useState('');
  const [localError, setLocalError] = useState('');

  const assignableTabIds = useMemo(
    () => existingTabs.filter((t) => t.kind !== 'all' && t.id !== 'all').map((t) => t.id),
    [existingTabs]
  );

  const tabLabelById = useMemo(
    () => new Map(existingTabs.map((t) => [t.id, t.label])),
    [existingTabs]
  );

  const hasAllTab = useMemo(
    () => existingTabs.some((t) => t.kind === 'all' || t.id === 'all'),
    [existingTabs]
  );

  const otherGroupTabsForEdit = useMemo(
    () =>
      editingTab
        ? existingTabs.filter((t) => t.id !== editingTab.id && t.kind !== 'all' && t.id !== 'all')
        : assignableTabIds.map((id) => existingTabs.find((t) => t.id === id)).filter(Boolean),
    [editingTab, existingTabs, assignableTabIds]
  );

  const dishCountByCatId = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of dishes || []) {
      if (d?.category_id) {
        map.set(d.category_id, (map.get(d.category_id) || 0) + 1);
      }
    }
    return map;
  }, [dishes]);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError('');
    setCatSearch('');
    if (editingTab) {
      setLabel(editingTab.label || '');
      setDescription(editingTab.description || '');
      setIcon(editingTab.icon || (editingTab.kind === 'all' ? 'grid' : 'utensils'));
      setKind(editingTab.kind === 'all' ? 'all' : 'group');
      const owned =
        editingTab.kind === 'all'
          ? []
          : (categories || [])
              .filter(
                (c) =>
                  normalizeCategoryGroupId(c.group_id, c.name || c.id, assignableTabIds) ===
                  editingTab.id
              )
              .map((c) => c.id);
      setSelectedCatIds(owned);
    } else {
      setLabel('');
      setDescription('');
      setIcon('utensils');
      setKind('group');
      setSelectedCatIds([]);
    }
  }, [isOpen, editingTab, categories, assignableTabIds]);

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories || [];
    return (categories || []).filter((c) => String(c.name || '').toLowerCase().includes(q));
  }, [categories, catSearch]);

  const handleKindChange = (nextKind: MenuTabKind) => {
    setKind(nextKind);
    if (nextKind === 'all') {
      setIcon('grid');
      if (!label.trim()) setLabel('All');
      if (!description.trim()) {
        setDescription('Shows every visible category across the entire menu.');
      }
    } else if (icon === 'grid') {
      setIcon('utensils');
    }
  };

  const toggleCat = (catId: string) => {
    const isChecked = selectedCatIds.includes(catId);
    if (isChecked && editingTab && otherGroupTabsForEdit.length === 0) {
      const ownedInitially =
        normalizeCategoryGroupId(
          categories.find((c) => c.id === catId)?.group_id,
          categories.find((c) => c.id === catId)?.name || catId,
          assignableTabIds
        ) === editingTab.id;
      if (ownedInitially) {
        setLocalError('Add another category tab first before moving categories out of the only tab.');
        return;
      }
    }
    setLocalError('');
    setSelectedCatIds((prev) =>
      isChecked ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      setLocalError('Please enter a tab label.');
      return;
    }
    const duplicate = existingTabs.find(
      (t) =>
        t.id !== editingTab?.id &&
        t.label.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (duplicate) {
      setLocalError(`A menu tab named "${cleanLabel}" already exists.`);
      return;
    }
    setLocalError('');
    await onSave({
      label: cleanLabel,
      description: description.trim(),
      icon,
      kind,
      category_ids: kind === 'group' ? selectedCatIds : undefined,
    });
  };

  const deleteOtherGroupTabs = useMemo(() => {
    if (!deleteState) return [];
    return existingTabs.filter(
      (t) => t.id !== deleteState.tab.id && t.kind !== 'all' && t.id !== 'all'
    );
  }, [deleteState, existingTabs]);

  return (
    <>
      {isOpen && (
        <div className="admin-modal-backdrop" onClick={() => !isSaving && onClose()}>
          <div
            className="admin-modal-content"
            style={{ maxWidth: '620px', width: '95%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
              }}
            >
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0, color: 'var(--admin-text-heading)' }}>
                  {editingTab ? `Edit Menu Tab: ${editingTab.label}` : 'Add New Menu Tab'}
                </h2>
                <p style={{ fontSize: '12.5px', color: 'var(--admin-text-muted)', margin: '4px 0 0 0' }}>
                  {editingTab
                    ? 'Update the tab name, icon, or which menu categories appear inside it.'
                    : 'Create a custom category tab that guests see in the menu navigation bar.'}
                </p>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-ghost admin-btn-sm"
                onClick={onClose}
                disabled={isSaving}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {localError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  marginBottom: '14px',
                  borderRadius: 'var(--admin-radius-sm)',
                  backgroundColor: 'var(--admin-danger-soft)',
                  color: 'var(--admin-danger)',
                  fontSize: '13px',
                  fontWeight: 500,
                }}
              >
                <AlertCircle size={16} />
                <span>{localError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="admin-grid-2" style={{ gap: '14px' }}>
                <div className="admin-form-group" style={{ marginBottom: '12px' }}>
                  <label className="admin-label" htmlFor="menu-tab-label-input">
                    Tab Label *
                  </label>
                  <input
                    id="menu-tab-label-input"
                    type="text"
                    maxLength={40}
                    className="admin-input"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. Desserts, Beverages, Combos"
                    required
                    autoFocus
                  />
                </div>

                {!editingTab && !hasAllTab ? (
                  <div className="admin-form-group" style={{ marginBottom: '12px' }}>
                    <label className="admin-label" htmlFor="menu-tab-kind-select">
                      Tab Type
                    </label>
                    <select
                      id="menu-tab-kind-select"
                      className="admin-select"
                      value={kind}
                      onChange={(e) => handleKindChange(e.target.value as MenuTabKind)}
                    >
                      <option value="group">Category Group (Shows assigned categories)</option>
                      <option value="all">All Categories (Shows entire menu)</option>
                    </select>
                  </div>
                ) : (
                  <div className="admin-form-group" style={{ marginBottom: '12px' }}>
                    <label className="admin-label">Tab Preview</label>
                    <div
                      style={{
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 12px',
                        borderRadius: 'var(--admin-radius-btn)',
                        background: 'var(--admin-surface-subtle)',
                        border: '1px solid var(--admin-border)',
                      }}
                    >
                      <span
                        className="admin-tab-preview-pill is-default"
                        style={{ padding: '4px 12px', fontSize: '12.5px' }}
                      >
                        <span
                          className="admin-tab-icon-svg"
                          aria-hidden="true"
                          dangerouslySetInnerHTML={{ __html: getMenuTabIconSvg(icon) }}
                        />
                        <span>{label.trim() || 'Tab Name'}</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="admin-form-group" style={{ marginBottom: '14px' }}>
                <label className="admin-label" htmlFor="menu-tab-desc-input">
                  Admin Note / Description (Optional)
                </label>
                <input
                  id="menu-tab-desc-input"
                  type="text"
                  maxLength={180}
                  className="admin-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary shown in Admin"
                />
              </div>

              <div className="admin-form-group" style={{ marginBottom: '16px' }}>
                <label className="admin-label">Menu Bar Icon</label>
                <div className="admin-tab-icon-grid" role="radiogroup" aria-label="Choose menu tab icon">
                  {MENU_TAB_ICON_OPTIONS.map((opt) => {
                    const selected = icon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setIcon(opt.id)}
                        className={`admin-tab-icon-choice ${selected ? 'is-selected' : ''}`}
                        title={opt.label}
                      >
                        <span
                          className="admin-tab-icon-svg"
                          aria-hidden="true"
                          dangerouslySetInnerHTML={{ __html: getMenuTabIconSvg(opt.id) }}
                        />
                        <span className="admin-tab-icon-name">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {kind === 'group' ? (
                <div className="admin-form-group" style={{ marginBottom: '18px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <label className="admin-label" style={{ margin: 0 }}>
                      Assign Categories to &ldquo;{label.trim() || 'this tab'}&rdquo; ({selectedCatIds.length} selected)
                    </label>
                    <input
                      type="text"
                      className="admin-input"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Filter categories..."
                      style={{ maxWidth: '190px', height: '30px', fontSize: '12px', padding: '0 10px' }}
                    />
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--admin-text-muted)', margin: '0 0 8px 0' }}>
                    Checked categories appear under this tab on the live menu. Checking a category moves it from its previous tab.
                  </p>
                  <div className="admin-tab-category-picker">
                    {filteredCategories.length === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', color: 'var(--admin-text-dim)', fontSize: '12.5px' }}>
                        No matching categories.
                      </div>
                    ) : (
                      filteredCategories.map((cat) => {
                        const checked = selectedCatIds.includes(cat.id);
                        const currentGroupId = normalizeCategoryGroupId(
                          cat.group_id,
                          cat.name || cat.id,
                          assignableTabIds
                        );
                        const currentGroupLabel = tabLabelById.get(currentGroupId) || currentGroupId;
                        const dishCount = dishCountByCatId.get(cat.id) || 0;
                        const isOwnedByOther = currentGroupId !== editingTab?.id;

                        return (
                          <label
                            key={cat.id}
                            className={`admin-tab-cat-option ${checked ? 'is-checked' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCat(cat.id)}
                              style={{ accentColor: 'var(--admin-primary-action)', cursor: 'pointer' }}
                            />
                            <span style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ fontWeight: 500, fontSize: '13px', color: 'var(--admin-text-main)' }}>
                                {cat.name}
                              </span>
                              <span style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', marginLeft: '6px' }}>
                                ({dishCount})
                              </span>
                            </span>
                            {isOwnedByOther ? (
                              <span
                                className="admin-badge admin-badge-neutral"
                                style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                              >
                                {checked ? `Move from ${currentGroupLabel}` : currentGroupLabel}
                              </span>
                            ) : (
                              <span
                                className="admin-badge admin-badge-success"
                                style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                              >
                                Assigned
                              </span>
                            )}
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--admin-radius-sm)',
                    background: 'var(--admin-surface-subtle)',
                    border: '1px solid var(--admin-border)',
                    fontSize: '12.5px',
                    color: 'var(--admin-text-secondary)',
                    marginBottom: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Layers size={16} />
                  <span>
                    This &ldquo;All&rdquo; tab automatically displays all visible categories across every menu group.
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={onClose}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={isSaving}
                >
                  <Check size={15} />
                  <span>
                    {isSaving
                      ? 'Saving...'
                      : editingTab
                        ? 'Save Tab Changes'
                        : 'Create Tab'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteState && (
        <div className="admin-modal-backdrop" onClick={() => !isSaving && onCancelDelete()}>
          <div
            className="admin-modal-content"
            style={{ maxWidth: '480px', width: '95%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ color: 'var(--admin-danger)', margin: 0, fontSize: '18px', fontWeight: 600 }}>
                Remove &ldquo;{deleteState.tab.label}&rdquo; Tab
              </h2>
              <button
                type="button"
                className="admin-btn admin-btn-ghost admin-btn-sm"
                onClick={onCancelDelete}
                disabled={isSaving}
                aria-label="Close delete confirmation"
              >
                <X size={18} />
              </button>
            </div>

            {deleteState.assignedCategories.length === 0 ? (
              <p style={{ color: 'var(--admin-text-muted)', lineHeight: 1.5, fontSize: '13.5px', margin: '0 0 18px 0' }}>
                {deleteState.tab.kind === 'all'
                  ? 'Remove the "All" tab from the live menu navigation? No categories or dishes will be affected, and you can re-add it anytime.'
                  : 'This tab has no categories assigned. Removing it will immediately take it off the live menu navigation bar.'}
              </p>
            ) : (
              <div>
                <p style={{ color: 'var(--admin-text-muted)', lineHeight: 1.5, fontSize: '13.5px', margin: '0 0 12px 0' }}>
                  This tab currently holds{' '}
                  <strong>{deleteState.assignedCategories.length}</strong>{' '}
                  {deleteState.assignedCategories.length === 1 ? 'category' : 'categories'}:{' '}
                  <span style={{ color: 'var(--admin-text-main)' }}>
                    {deleteState.assignedCategories.map((c) => c.name).slice(0, 6).join(', ')}
                    {deleteState.assignedCategories.length > 6
                      ? ` (+${deleteState.assignedCategories.length - 6} more)`
                      : ''}
                  </span>
                  .
                </p>

                {deleteOtherGroupTabs.length === 0 ? (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--admin-radius-sm)',
                      background: 'var(--admin-danger-soft)',
                      color: 'var(--admin-danger)',
                      fontSize: '13px',
                      marginBottom: '16px',
                    }}
                  >
                    You must create or keep at least one other category group tab to reassign these categories before deleting this tab.
                  </div>
                ) : (
                  <div className="admin-form-group" style={{ marginBottom: '18px' }}>
                    <label className="admin-label" htmlFor="reassign-tab-select">
                      Move assigned categories to *
                    </label>
                    <select
                      id="reassign-tab-select"
                      className="admin-select"
                      value={reassignToTabId}
                      onChange={(e) => setReassignToTabId(e.target.value)}
                    >
                      {deleteOtherGroupTabs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={onCancelDelete}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={onConfirmDelete}
                disabled={
                  isSaving ||
                  (deleteState.assignedCategories.length > 0 &&
                    (deleteOtherGroupTabs.length === 0 || !reassignToTabId))
                }
              >
                <Trash2 size={15} />
                <span>
                  {isSaving
                    ? 'Removing...'
                    : deleteState.assignedCategories.length > 0
                      ? 'Reassign & Remove Tab'
                      : 'Remove Tab'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
