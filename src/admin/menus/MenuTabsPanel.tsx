import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit,
  GripVertical,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  getMenuTabIconSvg,
  MenuTabCatalogItem,
  MenuTabId,
  normalizeCategoryGroupId,
} from '../../../menuTabs.config.js';
import { useDragReorderList } from './useDragReorderList';

interface MenuTabsPanelProps {
  tabs: MenuTabCatalogItem[];
  categories: any[];
  isSaving: boolean;
  statusMessage?: { type: 'success' | 'error'; text: string } | null;
  onSaveOrder: (nextOrder: MenuTabId[]) => Promise<void> | void;
  onResetDefault: () => Promise<void> | void;
  onOpenAdd: () => void;
  onOpenEdit: (tab: MenuTabCatalogItem) => void;
  onRequestDelete: (tab: MenuTabCatalogItem) => void;
}

export const MenuTabsPanel: React.FC<MenuTabsPanelProps> = ({
  tabs,
  categories,
  isSaving,
  statusMessage,
  onSaveOrder,
  onResetDefault,
  onOpenAdd,
  onOpenEdit,
  onRequestDelete,
}) => {
  const savedOrder = useMemo(() => tabs.map((t) => t.id), [tabs]);
  const savedOrderKey = savedOrder.join('|');
  const [draftOrder, setDraftOrder] = useState<MenuTabId[]>(savedOrder);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraftOrder(savedOrder);
  }, [savedOrderKey, savedOrder]);

  const tabMap = useMemo(() => new Map(tabs.map((t) => [t.id, t])), [tabs]);

  const orderedTabs = useMemo(() => {
    const resolved = draftOrder
      .map((id) => tabMap.get(id))
      .filter((t): t is MenuTabCatalogItem => Boolean(t));
    for (const tab of tabs) {
      if (!resolved.some((r) => r.id === tab.id)) {
        resolved.push(tab);
      }
    }
    return resolved;
  }, [draftOrder, tabMap, tabs]);

  const assignableTabIds = useMemo(
    () => tabs.filter((t) => t.kind !== 'all' && t.id !== 'all').map((t) => t.id),
    [tabs]
  );

  const categoriesByTabId = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const tab of tabs) {
      map.set(tab.id, []);
    }
    for (const cat of categories || []) {
      const groupId = normalizeCategoryGroupId(
        cat.group_id,
        cat.name || cat.id,
        assignableTabIds
      );
      if (!map.has(groupId)) map.set(groupId, []);
      map.get(groupId)!.push(cat);
    }
    return map;
  }, [tabs, categories, assignableTabIds]);

  const isDirty = useMemo(() => {
    if (draftOrder.length !== savedOrder.length) return true;
    return draftOrder.some((id, index) => id !== savedOrder[index]);
  }, [draftOrder, savedOrder]);

  const { draggingIndex, dragOverIndex, moveByStep, getDragProps } = useDragReorderList(
    draftOrder,
    setDraftOrder,
    isSaving
  );

  const canDeleteTab = (tab: MenuTabCatalogItem) => {
    if (tabs.length <= 1) return false;
    if (tab.kind === 'all' || tab.id === 'all') return true;
    const assignedCount = (categoriesByTabId.get(tab.id) || []).length;
    const otherGroupTabsCount = tabs.filter(
      (t) => t.id !== tab.id && t.kind !== 'all' && t.id !== 'all'
    ).length;
    if (assignedCount > 0 && otherGroupTabsCount === 0) return false;
    return true;
  };

  return (
    <div className="admin-card">
      <div
        className="admin-card-header"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 className="admin-card-title">Menu Category Tabs</h2>
          <p className="admin-card-subtitle" style={{ marginTop: '4px' }}>
            Add, rename, customize icons, assign categories, or drag rows to set the live menu bar order. The{' '}
            <strong>#1 tab</strong> becomes the default active tab when guests open the menu.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={onOpenAdd}
            disabled={isSaving}
          >
            <Plus size={15} />
            <span>Add Tab</span>
          </button>

          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={() => setConfirmReset((v) => !v)}
            disabled={isSaving}
            title="Restore default 4 tabs"
          >
            <RotateCcw size={14} />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-sm"
            onClick={() => onSaveOrder(draftOrder)}
            disabled={isSaving || !isDirty}
          >
            <Save size={14} />
            <span>{isSaving ? 'Saving...' : 'Save Order'}</span>
          </button>
        </div>
      </div>

      {confirmReset && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '10px 14px',
            marginBottom: '14px',
            borderRadius: 'var(--admin-radius-sm)',
            background: '#FEF3C7',
            border: '1px solid rgba(217, 119, 6, 0.35)',
            color: '#92400E',
            fontSize: '13px',
          }}
        >
          <span>
            Restore the 4 default tabs (Main Course, Starters &amp; Chinese, Fast Food, All)? Custom tabs will be removed and categories re-matched automatically.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="admin-btn admin-btn-ghost admin-btn-sm"
              onClick={() => setConfirmReset(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-danger admin-btn-sm"
              onClick={async () => {
                setConfirmReset(false);
                await onResetDefault();
              }}
              disabled={isSaving}
            >
              Confirm Reset
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '14px',
            borderRadius: 'var(--admin-radius-sm)',
            background:
              statusMessage.type === 'success'
                ? 'var(--admin-success-soft, #DCFCE7)'
                : 'var(--admin-danger-soft, #FEE2E2)',
            color:
              statusMessage.type === 'success'
                ? 'var(--admin-success, #166534)'
                : 'var(--admin-danger, #991B1B)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Live Preview Strip */}
      <div className="admin-tabs-preview-wrap">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <span className="admin-tabs-preview-label">
            Live Menu Bar Preview ({orderedTabs.length} {orderedTabs.length === 1 ? 'tab' : 'tabs'})
          </span>
          {isDirty && (
            <span className="admin-badge admin-badge-warning" style={{ fontSize: '11px' }}>
              Unsaved order changes — click Save Order
            </span>
          )}
        </div>
        <div className="admin-tabs-preview">
          {orderedTabs.map((tab, index) => (
            <span
              key={tab.id}
              className={`admin-tab-preview-pill ${index === 0 ? 'is-default' : ''}`}
            >
              <span
                className="admin-tab-icon-svg"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: getMenuTabIconSvg(tab.icon) }}
              />
              <span>{tab.label}</span>
              {index === 0 && (
                <span style={{ opacity: 0.85, fontSize: '11px', fontWeight: 500 }}>
                  &bull; #1 Default
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Draggable Rows */}
      <div className="admin-reorder-list">
        {orderedTabs.map((tab, index) => {
          const isAllTab = tab.kind === 'all' || tab.id === 'all';
          const assignedCats = categoriesByTabId.get(tab.id) || [];
          const deletable = canDeleteTab(tab);
          const dragProps = getDragProps(index);
          const isDragging = draggingIndex === index;
          const isDragOver = dragOverIndex === index && draggingIndex !== index;

          return (
            <div
              key={tab.id}
              {...dragProps}
              className={`admin-reorder-row ${isDragging ? 'is-dragging' : ''} ${
                isDragOver ? 'is-drag-over' : ''
              }`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '220px' }}>
                <span
                  className="admin-drag-handle"
                  title="Drag to reorder"
                  aria-hidden="true"
                >
                  <GripVertical size={18} />
                </span>

                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '9999px',
                    background: index === 0 ? 'var(--admin-primary-action, #3A2118)' : 'var(--admin-surface-subtle)',
                    color: index === 0 ? '#FFF8F0' : 'var(--admin-text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </span>

                <span
                  className="admin-tab-row-icon-box"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{
                    __html: `<span class="admin-tab-icon-svg">${getMenuTabIconSvg(tab.icon)}</span>`,
                  }}
                />

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '14.5px', color: 'var(--admin-text-heading)' }}>
                      {tab.label}
                    </span>

                    {index === 0 && (
                      <span className="admin-badge admin-badge-success" style={{ fontSize: '11px' }}>
                        Default Active Tab
                      </span>
                    )}

                    {isAllTab ? (
                      <span className="admin-badge admin-badge-info" style={{ fontSize: '11px' }}>
                        All Categories ({categories.length})
                      </span>
                    ) : (
                      <span className="admin-badge admin-badge-neutral" style={{ fontSize: '11px' }}>
                        {assignedCats.length} {assignedCats.length === 1 ? 'category' : 'categories'}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--admin-text-muted)',
                      marginTop: '3px',
                      lineHeight: 1.35,
                    }}
                  >
                    {tab.description
                      ? tab.description
                      : isAllTab
                        ? 'Displays all visible menu categories together.'
                        : assignedCats.length > 0
                          ? `Categories: ${assignedCats.slice(0, 4).map((c) => c.name).join(', ')}${
                              assignedCats.length > 4 ? ` (+${assignedCats.length - 4} more)` : ''
                            }`
                          : 'No categories assigned yet — click Edit to assign categories.'}
                  </div>
                </div>
              </div>

              <div
                style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={() => moveByStep(index, 'up')}
                  disabled={isSaving || index === 0}
                  title="Move Up"
                  aria-label={`Move ${tab.label} up`}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={() => moveByStep(index, 'down')}
                  disabled={isSaving || index === orderedTabs.length - 1}
                  title="Move Down"
                  aria-label={`Move ${tab.label} down`}
                >
                  <ArrowDown size={15} />
                </button>

                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => onOpenEdit(tab)}
                  disabled={isSaving}
                  title={`Edit ${tab.label}`}
                >
                  <Edit size={14} />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  style={{ color: deletable ? 'var(--admin-danger)' : 'var(--admin-text-dim)' }}
                  onClick={() => onRequestDelete(tab)}
                  disabled={isSaving || !deletable}
                  title={
                    deletable
                      ? `Remove ${tab.label}`
                      : tabs.length <= 1
                        ? 'Cannot remove the last remaining tab'
                        : 'Add another category group tab before removing the only category-holding tab'
                  }
                  aria-label={`Remove ${tab.label}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
