import React from 'react';
import { X } from 'lucide-react';
import { isLightHex } from './menuUtils';

interface MenuButtonForm {
  id?: string;
  type: string;
  label: string;
  url: string;
  phone: string;
  bg_color: string;
  hover_color: string;
  is_enabled: number;
  sort_order: number;
}

interface MenuButtonModalProps {
  isOpen: boolean;
  editingButton: any | null;
  buttonForm: MenuButtonForm;
  setButtonForm: React.Dispatch<React.SetStateAction<MenuButtonForm>>;
  isSaving?: boolean;
  onTypeChange: (newType: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export const MenuButtonModal: React.FC<MenuButtonModalProps> = ({
  isOpen,
  editingButton,
  buttonForm,
  setButtonForm,
  isSaving = false,
  onTypeChange,
  onClose,
  onSave,
}) => {
  if (!isOpen) return null;

  const isLight = isLightHex(buttonForm.bg_color);

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <div
        className="admin-modal-content"
        style={{ maxWidth: '540px', width: '100%', maxHeight: '92vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '18px',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 500, margin: 0, color: 'var(--admin-text-dark)' }}>
            {editingButton ? `Edit Button: "${editingButton.label}"` : 'Add Action Button'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--admin-text-muted)',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-form-group">
          <label className="admin-label">Button Type *</label>
          <select
            className="admin-select"
            value={buttonForm.type}
            onChange={(e) => onTypeChange(e.target.value)}
          >
            <option value="whatsapp">WhatsApp Order (Direct WhatsApp Prefill)</option>
            <option value="call_waiter">Call Waiter (Table Notification Alert)</option>
            <option value="zomato">Zomato (External Ordering Link)</option>
            <option value="swiggy">Swiggy (External Ordering Link)</option>
            <option value="custom">Custom (Custom Link & Action)</option>
          </select>
        </div>

        <div className="admin-form-group">
          <label className="admin-label">Button Label *</label>
          <input
            type="text"
            className="admin-input"
            required
            value={buttonForm.label}
            onChange={(e) => setButtonForm({ ...buttonForm, label: e.target.value })}
            placeholder="Enter button label"
          />
        </div>

        {(buttonForm.type === 'zomato' ||
          buttonForm.type === 'swiggy' ||
          buttonForm.type === 'custom') && (
          <div className="admin-form-group">
            <label className="admin-label">Target URL *</label>
            <input
              type="url"
              className="admin-input"
              value={buttonForm.url}
              onChange={(e) => setButtonForm({ ...buttonForm, url: e.target.value })}
              placeholder="Enter your website URL"
            />
          </div>
        )}

        {buttonForm.type === 'whatsapp' && (
          <div className="admin-form-group">
            <label className="admin-label">WhatsApp Number *</label>
            <input
              type="tel"
              autoComplete="tel"
              className="admin-input"
              value={buttonForm.phone}
              onChange={(e) => setButtonForm({ ...buttonForm, phone: e.target.value })}
              placeholder="Enter your phone number"
            />
            <small
              style={{
                color: 'var(--admin-text-muted)',
                fontSize: '11.5px',
                marginTop: '4px',
                display: 'block',
              }}
            >
              Orders dynamically include dish name, selected portion variant, and price.
            </small>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '14px',
            marginBottom: '16px',
          }}
        >
          <div className="admin-form-group">
            <label className="admin-label">Background Color</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="color"
                value={buttonForm.bg_color}
                onChange={(e) => setButtonForm({ ...buttonForm, bg_color: e.target.value })}
                style={{
                  width: '38px',
                  height: '38px',
                  border: '1px solid var(--admin-border)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
              <input
                type="text"
                className="admin-input"
                value={buttonForm.bg_color}
                onChange={(e) => setButtonForm({ ...buttonForm, bg_color: e.target.value })}
                style={{ flex: 1 }}
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Hover Wave Color</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="color"
                value={buttonForm.hover_color}
                onChange={(e) => setButtonForm({ ...buttonForm, hover_color: e.target.value })}
                style={{
                  width: '38px',
                  height: '38px',
                  border: '1px solid var(--admin-border)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
              <input
                type="text"
                className="admin-input"
                value={buttonForm.hover_color}
                onChange={(e) => setButtonForm({ ...buttonForm, hover_color: e.target.value })}
                style={{ flex: 1 }}
              />
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label className="admin-label" style={{ fontSize: '12px' }}>
            Quick Brand & Theme Presets
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
            {[
              { name: 'Logo Maroon', bg: '#3A2118', hover: '#F58220' },
              { name: 'Logo Orange', bg: '#F58220', hover: '#D96B0D' },
              { name: 'Warm Cream Pill', bg: '#FAF4EC', hover: '#EADECF' },
              { name: 'Zomato Red', bg: '#E23744', hover: '#B81D29' },
              { name: 'Swiggy Orange', bg: '#FC8019', hover: '#D8660C' },
              { name: 'Espresso Brown', bg: '#2B170B', hover: '#C04A0C' },
              { name: 'Dark Slate', bg: '#1F2937', hover: '#EA580C' },
            ].map((preset) => {
              const lightPreset = isLightHex(preset.bg);
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    setButtonForm({ ...buttonForm, bg_color: preset.bg, hover_color: preset.hover })
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    fontWeight: 500,
                    backgroundColor: preset.bg,
                    color: lightPreset ? '#2B170B' : '#FFFFFF',
                    border: lightPreset ? '1px solid #D5C2AF' : '1px solid transparent',
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  }}
                >
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <input
            type="checkbox"
            id="btnIsEnabled"
            checked={buttonForm.is_enabled === 1}
            onChange={(e) =>
              setButtonForm({ ...buttonForm, is_enabled: e.target.checked ? 1 : 0 })
            }
            style={{ cursor: 'pointer', width: '16px', height: '16px' }}
          />
          <label
            htmlFor="btnIsEnabled"
            style={{
              fontSize: '13.5px',
              fontWeight: 500,
              color: 'var(--admin-text-dark)',
              cursor: 'pointer',
            }}
          >
            Enable and show this button in menu modal
          </label>
        </div>

        <div
          style={{
            padding: '16px',
            backgroundColor: '#FAF4EC',
            borderRadius: '10px',
            marginBottom: '20px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 500,
              color: '#6B5545',
              textTransform: 'uppercase',
              marginBottom: '10px',
            }}
          >
            Live Button Preview
          </div>
          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: buttonForm.bg_color || '#1F2937',
              color: isLight ? '#2B170B' : '#FFFFFF',
              border: isLight ? '1px solid #D5C2AF' : '1px solid transparent',
              fontSize: '13px',
              fontWeight: 500,
              letterSpacing: '-0.02em',
              boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
              userSelect: 'none',
            }}
          >
            <span>{buttonForm.label || 'Action Button'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="admin-btn admin-btn-ghost" disabled={isSaving} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="admin-btn admin-btn-primary" disabled={isSaving} onClick={onSave}>
            {isSaving ? 'Saving...' : editingButton ? 'Save Changes' : 'Create Button'}
          </button>
        </div>
      </div>
    </div>
  );
};
