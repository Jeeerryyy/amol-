import React, { useState, useEffect } from 'react';
import { adminApi, adminFetch } from './adminApi';
import { AdminQRCodesSkeleton } from './AdminSkeleton';
import { apiUrl } from '../utils/api';
import {
  Download,
  Check,
  Copy,
  Edit3,
  Plus,
  Trash2,
  ExternalLink,
  BarChart2,
  Play,
  Pause,
  Eye,
  X,
  Layers,
} from 'lucide-react';

type StandTemplate = 'menu' | 'review';

interface QRCodeItem {
  id: string;
  slug?: string;
  label: string;
  destination: string;
  is_enabled: number | boolean;
  scanCount?: number;
  recommendedTemplate?: StandTemplate;
  created_at?: string;
  updated_at?: string;
}

export const AdminQRCodes: React.FC = () => {
  const cachedQrs = adminApi.getCached<QRCodeItem[]>('/qr-codes');
  const [qrs, setQrs] = useState<QRCodeItem[]>(Array.isArray(cachedQrs) ? cachedQrs : []);
  const [loading, setLoading] = useState<boolean>(!Array.isArray(cachedQrs));
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    label: string;
    slug: string;
    destination: string;
    is_enabled: boolean;
  }>({
    label: '',
    slug: '',
    destination: '',
    is_enabled: true,
  });

  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createForm, setCreateForm] = useState<{
    label: string;
    slug: string;
    destination: string;
    is_enabled: boolean;
  }>({
    label: '',
    slug: '',
    destination: '',
    is_enabled: true,
  });

  const [saveSuccess, setSaveSuccess] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState<boolean>(false);
  const [selectedTemplates, setSelectedTemplates] = useState<Record<string, StandTemplate>>({});
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewStand, setPreviewStand] = useState<{
    qr: QRCodeItem;
    template: StandTemplate;
    objectUrl: string;
  } | null>(null);

  const inferTemplate = (qr: QRCodeItem): StandTemplate => {
    if (qr.recommendedTemplate === 'menu' || qr.recommendedTemplate === 'review') {
      return qr.recommendedTemplate;
    }
    const text = `${qr.id} ${qr.slug || ''} ${qr.label} ${qr.destination}`.toLowerCase();
    return /(review|feedback|rate|rating|google|star)/i.test(text) ? 'review' : 'menu';
  };

  const getSelectedTemplate = (qr: QRCodeItem): StandTemplate => {
    return selectedTemplates[qr.id] || inferTemplate(qr);
  };

  useEffect(() => {
    return () => {
      if (previewStand?.objectUrl) {
        URL.revokeObjectURL(previewStand.objectUrl);
      }
    };
  }, [previewStand]);

  const loadQrs = () => {
    const hasCache = qrs.length > 0 || Boolean(adminApi.getCached('/qr-codes'));
    if (hasCache) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    adminFetch('/api/admin/qr-codes')
      .then((data: QRCodeItem[]) => {
        setQrs(data);
        setLoading(false);
        setRefreshing(false);
      })
      .catch((err: any) => {
        console.error(err);
        setErrorMessage(err.message || 'Failed to load QR codes');
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadQrs();
  }, []);

  const handleEditClick = (qr: QRCodeItem) => {
    setEditingId(qr.id);
    setEditForm({
      label: qr.label,
      slug: qr.slug || qr.id,
      destination: qr.destination,
      is_enabled: Boolean(qr.is_enabled),
    });
  };

  const handleToggleStatus = async (qr: QRCodeItem) => {
    if (busyId) return;
    setBusyId(qr.id);
    setErrorMessage('');
    const nextStatus = !qr.is_enabled;
    const prevQrs = qrs;
    setQrs((curr) => curr.map((item) => (item.id === qr.id ? { ...item, is_enabled: nextStatus } : item)));
    try {
      await adminFetch(`/api/admin/qr-codes/${qr.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          label: qr.label,
          slug: qr.slug || qr.id,
          destination: qr.destination,
          is_enabled: nextStatus,
        }),
      });
      setSaveSuccess(`${qr.label} is now ${nextStatus ? 'Active' : 'Paused'}.`);
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch (err: any) {
      setQrs(prevQrs);
      setErrorMessage(err.message || 'Failed to toggle status');
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      setErrorMessage('');
      await adminFetch(`/api/admin/qr-codes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setSaveSuccess(`Updated "${editForm.label}" successfully.`);
      setTimeout(() => setSaveSuccess(''), 3000);
      setEditingId(null);
      loadQrs();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update QR Code');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingCreate) return;
    try {
      setErrorMessage('');
      if (!createForm.label.trim()) {
        setErrorMessage('Please enter a descriptive label.');
        return;
      }
      setIsSubmittingCreate(true);
      await adminFetch('/api/admin/qr-codes', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setSaveSuccess(`Created new dynamic QR "${createForm.label}" successfully.`);
      setTimeout(() => setSaveSuccess(''), 3000);
      setIsCreating(false);
      setCreateForm({
        label: '',
        slug: '',
        destination: '',
        is_enabled: true,
      });
      loadQrs();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create QR Code');
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    if (busyId) return;
    if (!window.confirm(`Are you sure you want to delete "${label}"? This action cannot be undone.`)) {
      return;
    }
    setBusyId(id);
    try {
      await adminFetch(`/api/admin/qr-codes/${id}`, {
        method: 'DELETE',
      });
      setSaveSuccess(`Deleted "${label}".`);
      setTimeout(() => setSaveSuccess(''), 3000);
      loadQrs();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete QR code');
    } finally {
      setBusyId(null);
    }
  };

  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  };

  const fetchAuthorizedAsset = async (url: string): Promise<Response> => {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) {
      let msg = `Download failed (HTTP ${res.status})`;
      try {
        const json = await res.json();
        if (json?.error) msg = json.error;
      } catch {
        // Fallback to HTTP status message
      }
      throw new Error(msg);
    }
    return res;
  };

  const rasterizeSvgToPngBlob = async (svgText: string, width = 1800, height = 2700): Promise<Blob> => {
    const normalizedSvg = svgText.replace(
      /<svg\b([^>]*)>/i,
      (_full, attrs) =>
        `<svg${String(attrs)
          .replace(/\swidth="[^"]*"/i, '')
          .replace(/\sheight="[^"]*"/i, '')} width="${width}" height="${height}">`
    );

    const svgBlob = new Blob([normalizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not render SVG template into PNG image.'));
        img.src = svgUrl;
      });
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!pngBlob) throw new Error('Failed to encode high-resolution PNG.');
      return pngBlob;
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  };

  const handleDownload = async (
    qr: QRCodeItem,
    format: 'png' | 'svg' | 'pdf' | 'stand-svg' | 'stand-png',
    overrideTemplate?: StandTemplate
  ) => {
    const key = `${qr.id}:${format}`;
    if (downloadingKey) return;
    setDownloadingKey(key);
    setErrorMessage('');

    const slug = (qr.slug || qr.id).replace(/[^a-z0-9_-]/gi, '-');
    const tpl = overrideTemplate || getSelectedTemplate(qr);

    try {
      if (format === 'stand-png') {
        const res = await fetchAuthorizedAsset(
          apiUrl(`/api/admin/qr-codes/${qr.id}/download?format=stand-svg&template=${tpl}&inline=1`)
        );
        const svgText = await res.text();
        const pngBlob = await rasterizeSvgToPngBlob(svgText, 1800, 2700);
        triggerBlobDownload(pngBlob, `${slug}-${tpl}-stand.png`);
        setSaveSuccess(`Downloaded ${qr.label} printable stand PNG (1800x2700).`);
        setTimeout(() => setSaveSuccess(''), 3000);
        return;
      }

      const ext = format === 'pdf' ? 'pdf' : format === 'png' ? 'png' : 'svg';
      const fileName =
        format === 'pdf' || format === 'stand-svg'
          ? `${slug}-${tpl}-stand.${ext}`
          : `${slug}-qr.${ext}`;
      const res = await fetchAuthorizedAsset(
        apiUrl(`/api/admin/qr-codes/${qr.id}/download?format=${format}&template=${tpl}`)
      );
      const blob = await res.blob();
      triggerBlobDownload(blob, fileName);
      setSaveSuccess(`Downloaded ${fileName}.`);
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to download QR asset.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadAllStandPdfs = async () => {
    if (downloadingKey || qrs.length === 0) return;
    setDownloadingKey('all:pdf');
    setErrorMessage('');
    try {
      for (const qr of qrs) {
        const slug = (qr.slug || qr.id).replace(/[^a-z0-9_-]/gi, '-');
        const tpl = getSelectedTemplate(qr);
        const res = await fetchAuthorizedAsset(
          apiUrl(`/api/admin/qr-codes/${qr.id}/download?format=stand-pdf&template=${tpl}`)
        );
        const blob = await res.blob();
        triggerBlobDownload(blob, `${slug}-${tpl}-stand.pdf`);
        await new Promise((r) => setTimeout(r, 250));
      }
      setSaveSuccess(`Downloaded printable stand PDFs for all ${qrs.length} QR codes.`);
      setTimeout(() => setSaveSuccess(''), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed while downloading printable stands.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleOpenPreview = async (qr: QRCodeItem) => {
    const tpl = getSelectedTemplate(qr);
    setPreviewLoadingId(qr.id);
    setErrorMessage('');
    try {
      const res = await fetchAuthorizedAsset(
        apiUrl(`/api/admin/qr-codes/${qr.id}/download?format=stand-svg&template=${tpl}&inline=1`)
      );
      const svgText = await res.text();
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      setPreviewStand((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return { qr, template: tpl, objectUrl };
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load stand design preview.');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setSaveSuccess('Copied link: ' + url);
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch {
      setSaveSuccess('Permanent link: ' + url);
      setTimeout(() => setSaveSuccess(''), 4000);
    }
  };

  const siteUrl = window.location.origin;

  const destinationPresets = [
    { label: 'Main Menu', value: '/menu/' },
    { label: 'Special Menu', value: '/special-menu/' },
    { label: 'Review Page', value: '/review' },
    { label: 'Homepage', value: '/' },
  ];

  if (loading && qrs.length === 0) {
    return <AdminQRCodesSkeleton />;
  }

  return (
    <div>
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="admin-page-title">Dynamic QR Codes</h1>
            {refreshing && (
              <span className="admin-sync-badge">
                <span className="admin-sync-dot" aria-hidden="true" />
                Updating...
              </span>
            )}
          </div>
          <p className="admin-page-subtitle">
            All QR codes encode permanent short redirect URLs (/qr/:slug). Edit destinations anytime without re-printing table stands.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={handleDownloadAllStandPdfs}
            disabled={Boolean(downloadingKey) || qrs.length === 0}
            title="Download print-ready custom stand PDFs for every QR card"
          >
            <Download size={16} />
            <span>
              {downloadingKey === 'all:pdf' ? 'Downloading All Stands...' : 'Download All Stand PDFs'}
            </span>
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setIsCreating(!isCreating)}
          >
            <Plus size={16} />
            <span>{isCreating ? 'Close New QR Form' : 'Add New Dynamic QR'}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--admin-success-soft)',
            color: 'var(--admin-success)',
            borderRadius: 'var(--admin-radius-md)',
            marginBottom: '20px',
            fontWeight: 650,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Check size={18} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {errorMessage && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--admin-danger-soft, #FEE2E2)',
            color: 'var(--admin-danger, #DC2626)',
            borderRadius: 'var(--admin-radius-md)',
            marginBottom: '20px',
            fontWeight: 650,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Create New QR Code Modal / Drawer */}
      {isCreating && (
        <div className="admin-card" style={{ padding: '24px', marginBottom: '28px', border: '1.5px solid var(--admin-accent)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 500, margin: '0 0 16px 0', color: 'var(--admin-text-main)' }}>
            Create New Dynamic QR Code
          </h2>
          <form onSubmit={handleCreateNew}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Stand Label *</label>
                <input
                  type="text"
                  className="admin-input"
                  value={createForm.label}
                  onChange={(e) => setCreateForm({ ...createForm, label: e.target.value })}
                  placeholder="Enter stand label"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Permanent Slug * (/qr/:slug)</label>
                <input
                  type="text"
                  className="admin-input"
                  value={createForm.slug}
                  onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })}
                  placeholder="Enter URL slug"
                />
                <div className="admin-hint">Only lowercase letters, numbers, and dashes are allowed.</div>
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Destination Link (Editable Anytime)</label>
              <input
                type="text"
                className="admin-input"
                value={createForm.destination}
                onChange={(e) => setCreateForm({ ...createForm, destination: e.target.value })}
                placeholder="Enter destination URL"
                required
              />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--admin-text-dim)', alignSelf: 'center' }}>Quick Presets:</span>
                {destinationPresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className="admin-badge admin-badge-neutral"
                    style={{ cursor: 'pointer', border: '1px solid var(--admin-border)' }}
                    onClick={() => setCreateForm({ ...createForm, destination: preset.value })}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={createForm.is_enabled}
                  onChange={(e) => setCreateForm({ ...createForm, is_enabled: e.target.checked })}
                />
                <span>Active immediately upon creation</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setIsCreating(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={isSubmittingCreate}
              >
                {isSubmittingCreate ? 'Creating...' : 'Create Dynamic QR'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dynamic QRs Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '24px',
        }}
      >
        {qrs.map((qr) => {
          const isEditing = editingId === qr.id;
          const slug = qr.slug || qr.id;
          const encodedScanUrl = `${siteUrl}/qr/${slug}`;
          const isCore = ['menu', 'special', 'review'].includes(qr.id);

          return (
            <div key={qr.id} className="admin-card" style={{ padding: '26px' }}>
              {/* Header with Title and Status Switch */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="admin-badge admin-badge-neutral" style={{ fontWeight: 500, textTransform: 'uppercase' }}>
                      Slug: /qr/{slug}
                    </span>
                    {isCore && (
                      <span className="admin-badge" style={{ backgroundColor: 'var(--admin-surface-subtle)', color: 'var(--admin-text-dim)', fontSize: '11px' }}>
                        Core QR
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: '19px', fontWeight: 500, margin: '2px 0 0 0', color: 'var(--admin-text-main)' }}>
                    {qr.label}
                  </h2>
                </div>

                {/* 1-Click Active / Pause Toggle Button */}
                <button
                  type="button"
                  onClick={() => handleToggleStatus(qr)}
                  className={`admin-badge ${qr.is_enabled ? 'admin-badge-success' : 'admin-badge-danger'}`}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                  title="Click to toggle Active / Paused status"
                >
                  {qr.is_enabled ? (
                    <>
                      <Play size={11} fill="currentColor" />
                      <span>Active</span>
                    </>
                  ) : (
                    <>
                      <Pause size={11} fill="currentColor" />
                      <span>Paused</span>
                    </>
                  )}
                </button>
              </div>

              {/* QR Preview & Details Box */}
              <div style={{ display: 'flex', gap: '18px', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap' }}>
                {/* Visual QR Image Preview */}
                <div
                  style={{
                    width: '135px',
                    height: '135px',
                    backgroundColor: 'var(--admin-surface-subtle)',
                    border: '1.5px solid var(--admin-border)',
                    borderRadius: '12px',
                    padding: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={apiUrl(`/api/admin/qr-codes/${qr.id}/download?format=png&v=${encodeURIComponent(qr.updated_at || slug)}`)}
                    alt={qr.label}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Permanent Stand URL:
                  </div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 650,
                      color: 'var(--admin-accent)',
                      wordBreak: 'break-all',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                    onClick={() => copyUrl(encodedScanUrl)}
                    title="Click to copy permanent link"
                  >
                    <span>{encodedScanUrl}</span>
                    <Copy size={13} />
                  </div>

                  <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Current Destination:
                  </div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 650,
                      color: 'var(--admin-text-main)',
                      marginBottom: '10px',
                      wordBreak: 'break-all',
                    }}
                  >
                    {qr.destination || <em style={{ color: 'var(--admin-danger)' }}>Not set (shows fallback page)</em>}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--admin-text-muted)' }}>
                    <BarChart2 size={15} color="var(--admin-accent)" />
                    <span>Total Scans Logged:</span>
                    <strong style={{ color: 'var(--admin-text-main)', fontSize: '14px' }}>{qr.scanCount || 0}</strong>
                  </div>
                </div>
              </div>

              {/* Edit Mode vs Action Buttons */}
              {isEditing ? (
                <div style={{ background: 'var(--admin-surface-subtle)', padding: '16px', borderRadius: 'var(--admin-radius-md)', marginBottom: '18px' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">Label</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editForm.label}
                      onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                      placeholder="Enter label"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Slug (/qr/:slug)</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editForm.slug}
                      onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                      placeholder="Enter URL slug"
                    />
                    <div className="admin-hint">Unique short slug printed on the stand.</div>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Redirect Destination (URL or Path)</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editForm.destination}
                      onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })}
                      placeholder="Enter destination URL"
                    />
                    {/* Quick Preset Buttons */}
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', alignSelf: 'center' }}>Presets:</span>
                      {destinationPresets.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          className="admin-badge admin-badge-neutral"
                          style={{ cursor: 'pointer', fontSize: '11px' }}
                          onClick={() => setEditForm({ ...editForm, destination: preset.value })}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="admin-form-group" style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
                      <input
                        type="checkbox"
                        checked={editForm.is_enabled}
                        onChange={(e) => setEditForm({ ...editForm, is_enabled: e.target.checked })}
                      />
                      <span>Active (Uncheck to pause and show fallback page)</span>
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary admin-btn-sm"
                      disabled={busyId === qr.id}
                      onClick={() => handleSave(qr.id)}
                    >
                      {busyId === qr.id ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => handleEditClick(qr)}
                    style={{ flex: 1 }}
                  >
                    <Edit3 size={14} />
                    <span>Edit Destination & Slug</span>
                  </button>

                  <a
                    href={`/qr/${slug}?test=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    title="Test redirect in new tab (does not count as a scan)"
                  >
                    <ExternalLink size={14} />
                    <span>Test</span>
                  </a>

                  {!isCore && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      style={{ color: 'var(--admin-danger)' }}
                      onClick={() => handleDelete(qr.id, qr.label)}
                      title="Delete custom QR"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}

              {/* Downloadable Print-Ready Custom Stand Designs */}
              <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginBottom: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Layers size={13} color="var(--admin-accent)" />
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--admin-text-dim)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      Printable Stand Design
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <select
                      aria-label={`Printable template for ${qr.label}`}
                      className="admin-input"
                      value={getSelectedTemplate(qr)}
                      onChange={(e) =>
                        setSelectedTemplates((prev) => ({
                          ...prev,
                          [qr.id]: e.target.value as StandTemplate,
                        }))
                      }
                      style={{
                        padding: '4px 8px',
                        fontSize: '12px',
                        minWidth: '126px',
                        height: '28px',
                      }}
                    >
                      <option value="menu">Menu Stand SVG</option>
                      <option value="review">Review Stand SVG</option>
                    </select>

                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => handleOpenPreview(qr)}
                      disabled={previewLoadingId === qr.id}
                      title="Preview full printable stand design with orange QR"
                      style={{ padding: '4px 10px', height: '28px', fontSize: '12px' }}
                    >
                      <Eye size={13} />
                      <span>{previewLoadingId === qr.id ? 'Loading...' : 'Preview'}</span>
                    </button>
                  </div>
                </div>

                {/* Full Printable Stand Exports (SVG Template + Designed Orange QR) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary admin-btn-sm"
                    disabled={Boolean(downloadingKey)}
                    onClick={() => handleDownload(qr, 'pdf')}
                    title="Download print-ready 6x9 custom stand PDF (300 DPI + vector orange QR)"
                  >
                    <Download size={13} />
                    <span>{downloadingKey === `${qr.id}:pdf` ? 'Building...' : 'Stand PDF'}</span>
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    disabled={Boolean(downloadingKey)}
                    onClick={() => handleDownload(qr, 'stand-svg')}
                    title="Download full custom stand template SVG with embedded orange vector QR"
                  >
                    <Download size={13} />
                    <span>{downloadingKey === `${qr.id}:stand-svg` ? 'Building...' : 'Stand SVG'}</span>
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    disabled={Boolean(downloadingKey)}
                    onClick={() => handleDownload(qr, 'stand-png')}
                    title="Download high-resolution 1800x2700 PNG image of complete stand"
                  >
                    <Download size={13} />
                    <span>{downloadingKey === `${qr.id}:stand-png` ? 'Rendering...' : 'Stand PNG'}</span>
                  </button>
                </div>

                {/* Standalone Orange QR Code Assets */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                    Orange QR Code Only:
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      disabled={Boolean(downloadingKey)}
                      onClick={() => handleDownload(qr, 'png')}
                      title="1024px standalone orange designed QR PNG"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      <Download size={12} />
                      <span>QR PNG</span>
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      disabled={Boolean(downloadingKey)}
                      onClick={() => handleDownload(qr, 'svg')}
                      title="Scalable standalone orange designed QR SVG"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      <Download size={12} />
                      <span>QR SVG</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Printable Stand Design Preview Lightbox */}
      {previewStand && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Printable stand preview for ${previewStand.qr.label}`}
          onClick={() => setPreviewStand(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(18, 10, 6, 0.72)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="admin-card"
            style={{
              maxWidth: '540px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 650, color: 'var(--admin-text-main)' }}>
                  {previewStand.qr.label} — {previewStand.template === 'review' ? 'Review Stand' : 'Menu Stand'}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
                  Print-ready 2:3 design with styled orange QR ({siteUrl}/qr/{previewStand.qr.slug || previewStand.qr.id})
                </div>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() => setPreviewStand(null)}
                aria-label="Close preview"
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#f5ede4',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid var(--admin-border)',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <img
                src={previewStand.objectUrl}
                alt={`${previewStand.qr.label} Printable Stand`}
                style={{ width: '100%', maxHeight: '62vh', objectFit: 'contain', display: 'block' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <button
                type="button"
                className="admin-btn admin-btn-primary admin-btn-sm"
                disabled={Boolean(downloadingKey)}
                onClick={() => handleDownload(previewStand.qr, 'pdf', previewStand.template)}
              >
                <Download size={14} />
                <span>Stand PDF</span>
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={Boolean(downloadingKey)}
                onClick={() => handleDownload(previewStand.qr, 'stand-svg', previewStand.template)}
              >
                <Download size={14} />
                <span>Stand SVG</span>
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                disabled={Boolean(downloadingKey)}
                onClick={() => handleDownload(previewStand.qr, 'stand-png', previewStand.template)}
              >
                <Download size={14} />
                <span>Stand PNG</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
