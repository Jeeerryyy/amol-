import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw, Save } from 'lucide-react';
import {
  DEFAULT_MENU_TABS_ORDER,
  MENU_TABS_CATALOG,
  MenuTabId,
} from '../../../menuTabs.config.js';
import { useDragReorderList } from './useDragReorderList';

interface MenuTabsPanelProps {
  savedOrder: MenuTabId[];
  isSaving: boolean;
  statusMessage: string | null;
  onSaveOrder: (nextOrder: MenuTabId[]) => Promise<void> | void;
  onResetDefault: () => Promise<void> | void;
}

const CATALOG_MAP = new Map(MENU_TABS_CATALOG.map((item) => [item.id, item]));

export const MenuTabsPanel: React.FC<MenuTabsPanelProps> = ({
  savedOrder,
  isSaving,
  statusMessage,
  onSaveOrder,
  onResetDefault,
}) => {
  const [draftOrder, setDraftOrder] = useState<MenuTabId[]>(savedOrder);

  useEffect(() => {
    setDraftOrder(savedOrder);
  }, [savedOrder]);

  const { draggingIndex, dragOverIndex, moveByStep, getDragProps } =
    useDragReorderList<MenuTabId>(draftOrder, setDraftOrder, isSaving);

  const isDirty = useMemo(
    () => draftOrder.join(',') !== savedOrder.join(','),
    [draftOrder, savedOrder]
  );

  const isAlreadyDefault = useMemo(
    () =>
      draftOrder.join(',') === DEFAULT_MENU_TABS_ORDER.join(',') &&
      savedOrder.join(',') === DEFAULT_MENU_TABS_ORDER.join(','),
    [draftOrder, savedOrder]
  );

  return (
    <div style={{ maxWidth: '820px' }}>
      <div className="admin-card">
        <div
          className="admin-card-header"
          style={{ flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start' }}
        >
          <div style={{ minWidth: 0, flex: '1 1 320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 className="admin-card-title">Menu Category Tabs Order</h3>
              {isDirty && (
                <span className="admin-badge admin-badge-warning">Unsaved changes</span>
              )}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', margin: '4px 0 0 0' }}>
              Drag rows or use the Up/Down buttons to set the order on the live menu. The{' '}
              <strong>#1 tab</strong> becomes the default active tab when guests open the menu.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={onResetDefault}
              disabled={isSaving || isAlreadyDefault}
            >
              <RotateCcw size={14} />
              <span>Reset to default</span>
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

        {/* Live Frontend Order Preview */}
        <div className="admin-tabs-preview-wrap">
          <span className="admin-tabs-preview-label">Menu bar preview (opens with #1):</span>
          <div className="admin-tabs-preview" role="list" aria-label="Menu tabs order preview">
            {draftOrder.map((tabId, idx) => {
              const meta = CATALOG_MAP.get(tabId);
              return (
                <span
                  key={tabId}
                  role="listitem"
                  className={`admin-tab-preview-pill ${idx === 0 ? 'is-default' : ''}`}
                >
                  <span style={{ opacity: 0.72, fontWeight: 700 }}>{idx + 1}.</span>{' '}
                  <span>{meta?.label || tabId}</span>
                </span>
              );
            })}
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: '10px 14px',
              backgroundColor: 'var(--admin-success-soft)',
              color: 'var(--admin-success)',
              border: '1px solid rgba(46, 125, 50, 0.25)',
              borderRadius: 'var(--admin-radius-sm)',
              marginBottom: '14px',
              fontSize: '13.5px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Check size={16} />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="admin-reorder-list" role="list" aria-label="Reorder menu tabs">
          {draftOrder.map((tabId, index) => {
            const meta = CATALOG_MAP.get(tabId);
            const label = meta?.label || tabId;
            const isDragging = draggingIndex === index;
            const isDragOver = dragOverIndex === index && draggingIndex !== null && draggingIndex !== index;

            return (
              <div
                key={tabId}
                role="listitem"
                data-tab-id={tabId}
                {...getDragProps(index)}
                className={[
                  'admin-reorder-row',
                  isDragging ? 'is-dragging' : '',
                  isDragOver ? 'is-drag-over' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 240px' }}>
                  <span
                    className="admin-drag-handle"
                    aria-hidden="true"
                    title="Drag to reorder"
                  >
                    <GripVertical size={17} />
                  </span>

                  <span className={`admin-badge ${index === 0 ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                    {index === 0 ? '#1 · Default' : `#${index + 1}`}
                  </span>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14.5px', color: 'var(--admin-text-main)' }}>
                      {label}
                    </div>
                    {meta?.description && (
                      <div style={{ fontSize: '12.5px', color: 'var(--admin-text-dim)', marginTop: '2px' }}>
                        {meta.description}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => moveByStep(index, 'up')}
                    disabled={isSaving || index === 0}
                    aria-label={`Move ${label} up`}
                    title={`Move ${label} up`}
                    style={{ minWidth: '36px', minHeight: '36px', padding: '0 8px' }}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => moveByStep(index, 'down')}
                    disabled={isSaving || index === draftOrder.length - 1}
                    aria-label={`Move ${label} down`}
                    title={`Move ${label} down`}
                    style={{ minWidth: '36px', minHeight: '36px', padding: '0 8px' }}
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
