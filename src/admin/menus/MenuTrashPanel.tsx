import React from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';

export const MenuTrashPanel: React.FC<{
  trashedDishes: any[];
  busyActionId: string | null;
  onRestore: (dish: any) => void;
  onPermanentDelete: (dish: any) => void;
}> = ({ trashedDishes, busyActionId, onRestore, onPermanentDelete }) => (
  <div className="admin-card">
    <div style={{ marginBottom: '14px' }}>
      <h3 style={{ margin: '0 0 4px', fontSize: '17px', color: 'var(--admin-text-heading)' }}>
        Deleted Dishes Trash
      </h3>
      <p style={{ margin: 0, fontSize: '13px', color: 'var(--admin-text-muted)' }}>
        Restore accidentally deleted dishes back to your menus, or purge them permanently.
      </p>
    </div>
    {trashedDishes.length === 0 ? (
      <div style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>
        Trash is empty.
      </div>
    ) : (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Dish Name</th>
              <th>Price</th>
              <th>Deleted On</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {trashedDishes.map((td) => (
              <tr key={td.id}>
                <td>
                  <strong>{td.name}</strong>
                </td>
                <td>
                  {td.price_type === 'variants' && td.variants?.length
                    ? `₹ ${td.variants[0]?.base_price ?? 0}+`
                    : `₹ ${td.base_price ?? 0}`}
                </td>
                <td style={{ fontSize: '12.5px', color: 'var(--admin-text-muted)' }}>
                  {td.deleted_at ? new Date(td.deleted_at).toLocaleDateString('en-IN') : '—'}
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    disabled={busyActionId === td.id}
                    onClick={() => onRestore(td)}
                    style={{ marginRight: '8px' }}
                  >
                    <RotateCcw size={13} />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    disabled={busyActionId === td.id}
                    onClick={() => onPermanentDelete(td)}
                  >
                    <Trash2 size={13} />
                    <span>Purge</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);
