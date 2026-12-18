import React, { useRef, useState } from 'react';
import { Upload, Trash2, AlertCircle } from 'lucide-react';
import { adminApi, CloudinaryUploadResult } from '../adminApi';
import { optimizeImageUrl } from '../../utils/network';

interface WebsiteImageFieldProps {
  label: string;
  value: string;
  publicId?: string | null;
  fallbackUrl?: string;
  required?: boolean;
  clearLabel?: string;
  placeholder?: string;
  helperText?: string;
  onChange: (nextUrl: string, nextPublicId: string | null) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

export function isValidMediaInput(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const WebsiteImageField: React.FC<WebsiteImageFieldProps> = ({
  label,
  value,
  fallbackUrl = '/images/hero-dish-card.jpg',
  required = false,
  clearLabel = 'Clear Image',
  placeholder = '/images/hero-dish-card.jpg or https://...',
  helperText,
  onChange,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  const previewUrl = optimizeImageUrl(value.trim() || fallbackUrl, 480) || fallbackUrl;
  const urlValid = isValidMediaInput(value);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadProgress(10);
    try {
      const res: CloudinaryUploadResult = await adminApi.uploadToCloudinary(
        file,
        'amol-veg-resto/website',
        (pct) => setUploadProgress(pct)
      );
      setPreviewBroken(false);
      onChange(res.url || res.secure_url, res.public_id || null);
      onNotify?.('Image uploaded to Cloudinary', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Image upload failed';
      setUploadError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setUploadProgress(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <label className="admin-form-label" style={{ marginBottom: 0 }}>
        {label} {required && '*'}
      </label>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div
          style={{
            width: '104px',
            height: '78px',
            borderRadius: '8px',
            overflow: 'hidden',
            border: '1px solid #e5e7eb',
            background: '#f8fafc',
            flexShrink: 0,
            position: 'relative',
          }}
        >
          <img
            src={previewBroken ? fallbackUrl : previewUrl}
            alt={label}
            onError={() => setPreviewBroken(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          {!value.trim() && fallbackUrl && (
            <span
              style={{
                position: 'absolute',
                bottom: '4px',
                left: '4px',
                right: '4px',
                background: 'rgba(15, 23, 42, 0.72)',
                color: '#fff',
                fontSize: '9px',
                textAlign: 'center',
                borderRadius: '4px',
                padding: '1px 4px',
              }}
            >
              Using Fallback
            </span>
          )}
        </div>

        <div style={{ flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-outline admin-btn-sm"
              disabled={uploadProgress !== null}
              onClick={() => fileInputRef.current?.click()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Upload size={14} />
              {uploadProgress !== null
                ? `Uploading ${uploadProgress}%`
                : value.trim()
                ? 'Replace Photo'
                : 'Upload Photo'}
            </button>

            {value.trim() && (
              <button
                type="button"
                className="admin-btn admin-btn-outline admin-btn-sm"
                onClick={() => {
                  setPreviewBroken(false);
                  setUploadError(null);
                  onChange('', null);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#b91c1c' }}
              >
                <Trash2 size={13} />
                {clearLabel}
              </button>
            )}
          </div>

          <input
            type="text"
            className="admin-form-input"
            value={value}
            placeholder={placeholder}
            onChange={(e) => {
              setPreviewBroken(false);
              setUploadError(null);
              onChange(e.target.value, null);
            }}
            style={!urlValid ? { borderColor: '#dc2626' } : undefined}
          />
        </div>
      </div>

      {uploadProgress !== null && (
        <div
          style={{
            height: '5px',
            width: '100%',
            background: '#e5e7eb',
            borderRadius: '999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${uploadProgress}%`,
              height: '100%',
              background: '#7b1113',
              transition: 'width 150ms ease',
            }}
          />
        </div>
      )}

      {!urlValid && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#dc2626', fontSize: '12px' }}>
          <AlertCircle size={14} />
          Enter a relative path (/images/...) or valid https:// / http:// image URL.
        </div>
      )}

      {uploadError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#dc2626', fontSize: '12px' }}>
          <AlertCircle size={14} />
          {uploadError}
        </div>
      )}

      {helperText && <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>{helperText}</p>}
    </div>
  );
};
