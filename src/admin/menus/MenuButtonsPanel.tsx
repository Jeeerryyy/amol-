import React from 'react';
import {
  Plus,
  Sliders,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Edit,
  Trash2,
} from 'lucide-react';
import { isLightHex, renderAdminButtonIcon } from './menuUtils';

interface MenuButtonsPanelProps {
  buttons: any[];
  onOpenCreate: () => void;
  onOpenEdit: (btn: any) => void;
  onToggleEnable: (btn: any) => void;
  onReorder: (index: number, direction: 'up' | 'down') => void;
  onDelete: (btnId: string) => void;
}

export const MenuButtonsPanel: React.FC<MenuButtonsPanelProps> = ({
  buttons,
  onOpenCreate,
  onOpenEdit,
  onToggleEnable,
  onReorder,
  onDelete,
}) => (
  <div style={{ maxWidth: '960px' }}>
    <div className="admin-card">
      <div
        className="admin-card-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div>
          <h3 className="admin-card-title">Customizable Menu Action Buttons ({buttons.length})</h3>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', margin: '4px 0 0 0' }}>
            Manage, customize colors, reorder, or enable/disable order and service action buttons in the dish detail modal.
          </p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={onOpenCreate}>
          <Plus size={16} />
          <span>Add Button</span>
        </button>
      </div>

      {buttons.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--admin-text-muted)' }}>
          <Sliders size={40} style={{ opacity: 0.35, marginBottom: '12px' }} />
          <h4 style={{ margin: '0 0 6px 0', color: 'var(--admin-text-dark)' }}>
            No Action Buttons Configured
          </h4>
          <p style={{ fontSize: '13.5px', margin: 0 }}>
            Add WhatsApp, Call Waiter, Zomato, Swiggy, or custom external buttons.
          </p>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            style={{ marginTop: '16px' }}
            onClick={onOpenCreate}
          >
            <Plus size={16} />
            <span>Create First Button</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
          {buttons.map((btn, index) => {
            const isEnabled = btn.is_enabled === 1 || btn.is_enabled === true;
            const isLight = isLightHex(btn.bg_color);
            return (
              <div
                key={btn.id}
                className="admin-menu-button-row"
                data-button-id={btn.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '16px 20px',
                  border: '1px solid var(--admin-border)',
                  borderRadius: 'var(--admin-radius-md)',
                  backgroundColor: isEnabled ? '#FFFFFF' : 'var(--admin-card-bg-subtle, #F9FAFB)',
                  opacity: isEnabled ? 1 : 0.65,
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 280px', minWidth: 0 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      disabled={index === 0}
                      style={{ padding: '2px', height: '24px', width: '24px' }}
                      onClick={() => onReorder(index, 'up')}
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      disabled={index === buttons.length - 1}
                      style={{ padding: '2px', height: '24px', width: '24px' }}
                      onClick={() => onReorder(index, 'down')}
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 500,
                          textTransform: 'uppercase',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor:
                            btn.type === 'whatsapp'
                              ? 'rgba(58, 33, 24, 0.10)'
                              : btn.type === 'zomato'
                              ? 'rgba(226, 55, 68, 0.15)'
                              : btn.type === 'swiggy'
                              ? 'rgba(245, 130, 32, 0.15)'
                              : btn.type === 'call_waiter'
                              ? 'rgba(43, 23, 11, 0.12)'
                              : 'rgba(79, 70, 229, 0.15)',
                          color:
                            btn.type === 'whatsapp'
                              ? 'var(--ds-primary, #3A2118)'
                              : btn.type === 'zomato'
                              ? '#E23744'
                              : btn.type === 'swiggy'
                              ? '#D96B0D'
                              : btn.type === 'call_waiter'
                              ? '#2B170B'
                              : '#4F46E5',
                        }}
                      >
                        {btn.type.replace('_', ' ')}
                      </span>
                      <span style={{ fontSize: '15px', fontWeight: 500, color: 'var(--admin-text-dark)' }}>
                        {btn.label}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--admin-text-muted)',
                        marginTop: '4px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {btn.type === 'whatsapp' && (
                        <span>Phone: {btn.phone || 'Not set'} (Auto dish prefill)</span>
                      )}
                      {btn.type === 'call_waiter' && <span>Notifies table service bell on screen</span>}
                      {(btn.type === 'zomato' || btn.type === 'swiggy' || btn.type === 'custom') && (
                        <span>Links to: {btn.url || '(none)'}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                    title={`Base: ${btn.bg_color || '#1F2937'}, Hover: ${btn.hover_color || '#EA580C'}`}
                  >
                    <span
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: btn.bg_color || '#1F2937',
                        border: '2px solid #FFFFFF',
                        boxShadow: '0 0 0 1px #E5E7EB',
                      }}
                    />
                    <span
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: btn.hover_color || '#EA580C',
                        border: '2px solid #FFFFFF',
                        boxShadow: '0 0 0 1px #E5E7EB',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      padding: '8px 20px',
                      borderRadius: '8px',
                      backgroundColor: btn.bg_color || '#1F2937',
                      color: isLight ? '#2B170B' : '#FFFFFF',
                      border: isLight ? '1px solid #D5C2AF' : '1px solid transparent',
                      fontSize: '13px',
                      fontWeight: 500,
                      overflow: 'hidden',
                      letterSpacing: '-0.01em',
                      cursor: 'pointer',
                      userSelect: 'none',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    }}
                  >
                    {renderAdminButtonIcon(btn.type, 14)}
                    <span style={{ position: 'relative', zIndex: 2 }}>{btn.label}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`admin-btn ${isEnabled ? 'admin-btn-secondary' : 'admin-btn-ghost'} admin-btn-sm`}
                    onClick={() => onToggleEnable(btn)}
                    title={isEnabled ? 'Hide this button from menu' : 'Show this button on menu'}
                  >
                    {isEnabled ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => onOpenEdit(btn)}
                    title="Edit button"
                  >
                    <Edit size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    style={{ color: 'var(--admin-danger)' }}
                    onClick={() => onDelete(btn.id)}
                    title="Delete button"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);
