import React from 'react';
import { ArrowDown, ArrowUp, Edit, GripVertical, Plus, Trash2 } from 'lucide-react';
import {
  CHINESE_SUBGROUP_CATEGORY_IDS,
  DEFAULT_MENU_TABS,
  MenuTabCatalogItem,
  normalizeCategoryGroupId,
} from '../../../menuTabs.config.js';
import { useDragReorderList } from './useDragReorderList';

const CHINESE_ID_SET = new Set(CHINESE_SUBGROUP_CATEGORY_IDS);

export const MenuCategoriesPanel: React.FC<{
  categories: any[];
  dishes: any[];
  menuTabs?: MenuTabCatalogItem[];
  onOpenAdd: () => void;
  onOpenEdit: (cat: any) => void;
  onMoveOrder: (index: number, direction: 'up' | 'down') => void;
  onReorderList?: (nextCategories: any[]) => void;
  onDelete: (cat: any) => void;
}> = ({
  categories,
  dishes,
  menuTabs = DEFAULT_MENU_TABS,
  onOpenAdd,
  onOpenEdit,
  onMoveOrder,
  onReorderList,
  onDelete,
}) => {
  const tabLabelMap = new Map(menuTabs.map((item) => [item.id, item.label]));
  const assignableTabIds = menuTabs
    .filter((t) => t.kind !== 'all' && t.id !== 'all')
    .map((t) => t.id);
  const handleReorder = (nextCats: any[]) => {
    if (onReorderList) {
      onReorderList(nextCats);
    }
  };

  const { draggingIndex, dragOverIndex, getDragProps } = useDragReorderList<any>(
    categories,
    handleReorder,
    !onReorderList
  );

  return (
    <div style={{ maxWidth: '920px' }}>
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">Shared Categories ({categories.length})</h3>
            <p style={{ fontSize: '12.5px', color: 'var(--admin-text-muted)', margin: '4px 0 0 0' }}>
              Drag rows or use Up/Down arrows to reorder how categories appear on the menu grid.
            </p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-sm"
            onClick={onOpenAdd}
          >
            <Plus size={14} />
            <span>Add Category</span>
          </button>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Menu Tab</th>
                <th>Dishes Count</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Reorder & Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, idx) => {
                const count = dishes.filter((d) => d.category_id === cat.id).length;
                const groupId = normalizeCategoryGroupId(
                  cat.group_id,
                  cat.name || cat.id,
                  assignableTabIds
                );
                const tabLabel = tabLabelMap.get(groupId) || groupId;
                const isChineseGroup =
                  groupId === 'starters' &&
                  (CHINESE_ID_SET.has(cat.id) || /\bchinese\b|\bnoodle/i.test(String(cat.name || '')));
                const isDragging = draggingIndex === idx;
                const isDragOver = dragOverIndex === idx && draggingIndex !== null && draggingIndex !== idx;
                return (
                  <tr
                    key={cat.id}
                    {...(onReorderList ? getDragProps(idx) : {})}
                    className={[
                      onReorderList ? 'admin-reorder-tr' : '',
                      isDragging ? 'is-dragging' : '',
                      isDragOver ? 'is-drag-over' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {onReorderList && (
                          <span className="admin-drag-handle" aria-hidden="true" title="Drag to reorder">
                            <GripVertical size={15} />
                          </span>
                        )}
                        <img
                          src={cat.image_url || '/images/dish-placeholder.svg'}
                          alt={cat.name}
                          onError={(e) => {
                            e.currentTarget.src = '/images/dish-placeholder.svg';
                          }}
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            border: '1px solid var(--admin-border)',
                            flexShrink: 0,
                            backgroundColor: '#F8EFE4',
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 500 }}>{cat.name}</div>
                          {cat.description && (
                            <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
                              {cat.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span className="admin-badge admin-badge-info" style={{ whiteSpace: 'nowrap' }}>
                          {tabLabel}
                        </span>
                        {isChineseGroup && (
                          <span className="admin-badge admin-badge-warning" style={{ fontSize: '10.5px', whiteSpace: 'nowrap' }}>
                            Chinese
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{count} {count === 1 ? 'dish' : 'dishes'}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          cat.visible ? 'admin-badge-success' : 'admin-badge-neutral'
                        }`}
                      >
                        {cat.visible ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => onMoveOrder(idx, 'up')}
                        disabled={idx === 0}
                        aria-label={`Move ${cat.name} up`}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => onMoveOrder(idx, 'down')}
                        disabled={idx === categories.length - 1}
                        aria-label={`Move ${cat.name} down`}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => onOpenEdit(cat)}
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        style={{ color: 'var(--admin-danger)' }}
                        onClick={() => onDelete(cat)}
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
