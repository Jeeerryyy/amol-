import React from 'react';
import { ArrowDown, ArrowUp, Edit, Plus, Trash2 } from 'lucide-react';

export const MenuCategoriesPanel: React.FC<{
  categories: any[];
  dishes: any[];
  onOpenAdd: () => void;
  onOpenEdit: (cat: any) => void;
  onMoveOrder: (index: number, direction: 'up' | 'down') => void;
  onDelete: (cat: any) => void;
}> = ({ categories, dishes, onOpenAdd, onOpenEdit, onMoveOrder, onDelete }) => (
  <div style={{ maxWidth: '800px' }}>
    <div className="admin-card">
      <div className="admin-card-header">
        <h3 className="admin-card-title">Shared Categories ({categories.length})</h3>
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
              <th>Dishes Count</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Reorder & Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat, idx) => {
              const count = dishes.filter((d) => d.category_id === cat.id).length;
              return (
                <tr key={cat.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {cat.image_url && (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            border: '1px solid var(--admin-border)',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 500 }}>{cat.name}</div>
                        {cat.description && <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>{cat.description}</div>}
                      </div>
                    </div>
                  </td>
                  <td>{count} dishes</td>
                  <td>
                    <span className={`admin-badge ${cat.visible ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                      {cat.visible ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => onMoveOrder(idx, 'up')}
                      disabled={idx === 0}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => onMoveOrder(idx, 'down')}
                      disabled={idx === categories.length - 1}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => onOpenEdit(cat)}
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      style={{ color: 'var(--admin-danger)' }}
                      onClick={() => onDelete(cat)}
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
