import React from 'react';
import { sanitizeLegalHtml } from '../../utils/sanitize';
import { LegalPage, SeoPage } from './websiteTypes';

export const LegalTab: React.FC<{
  legalPages: LegalPage[];
  selectedLegalPage: LegalPage | null;
  setSelectedLegalPage: React.Dispatch<React.SetStateAction<LegalPage | null>>;
  savingLegal: boolean;
  onSaveLegalPage: (e: React.FormEvent) => void;
}> = ({ legalPages, selectedLegalPage, setSelectedLegalPage, savingLegal, onSaveLegalPage }) => (
  <div>
    <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
      {legalPages.map((page) => (
        <button
          key={page.id}
          className={`admin-btn ${selectedLegalPage?.id === page.id ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => setSelectedLegalPage(page)}
        >
          {page.title}
        </button>
      ))}
    </div>

    {selectedLegalPage && (
      <form onSubmit={onSaveLegalPage} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--admin-text-heading)' }}>Edit {selectedLegalPage.title}</h3>
          <span style={{ fontSize: '12px', color: '#888' }}>
            Last updated: {new Date(selectedLegalPage.updated_at).toLocaleDateString('en-IN')}
          </span>
        </div>

        <div>
          <label className="admin-form-label">Page Title</label>
          <input
            type="text"
            className="admin-form-input"
            value={selectedLegalPage.title}
            onChange={(e) => setSelectedLegalPage({ ...selectedLegalPage, title: e.target.value })}
            placeholder="Enter page title"
            required
          />
        </div>

        <div>
          <label className="admin-form-label">
            Content (HTML / Rich Text)
            <span style={{ fontWeight: 'normal', color: '#888', marginLeft: '6px' }}>
              (Safe tags &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt; allowed; all script tags stripped)
            </span>
          </label>
          <textarea
            className="admin-form-input"
            rows={14}
            style={{ fontFamily: 'monospace', fontSize: '13px' }}
            value={selectedLegalPage.content_html}
            onChange={(e) => setSelectedLegalPage({ ...selectedLegalPage, content_html: e.target.value })}
            placeholder="Enter content"
            required
          />
        </div>

        <div style={{ padding: '12px', background: 'var(--admin-surface-subtle)', border: '1px solid var(--admin-border)', borderRadius: 'var(--admin-radius-sm)' }}>
          <strong style={{ fontSize: '12px', color: 'var(--admin-text-main)' }}>Live Preview (Sanitized):</strong>
          <div
            style={{ marginTop: '8px', fontSize: '13px', lineHeight: 1.6 }}
            dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(selectedLegalPage.content_html) }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={savingLegal}>
            {savingLegal ? 'Saving...' : `Save ${selectedLegalPage.title}`}
          </button>
        </div>
      </form>
    )}
  </div>
);

export const SeoTab: React.FC<{
  seoPages: SeoPage[];
  setSeoPages: React.Dispatch<React.SetStateAction<SeoPage[]>>;
  savingSeoId: string | null;
  onSaveSeoPage: (page: SeoPage) => void;
}> = ({ seoPages, setSeoPages, savingSeoId, onSaveSeoPage }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
    <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
      Control browser tab titles, Google meta descriptions, social OpenGraph sharing images, and indexing per page.
    </p>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
      {seoPages.map((page) => (
        <div key={page.id} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '16px', color: 'var(--admin-primary-action)' }}>{page.page_name}</strong>
            <span className={`admin-badge ${page.noindex ? 'admin-badge-warning' : 'admin-badge-success'}`}>
              {page.noindex ? 'noindex (hidden from Google)' : 'indexed'}
            </span>
          </div>

          <div>
            <label className="admin-form-label">Browser & Search Title</label>
            <input
              type="text"
              className="admin-form-input"
              value={page.title}
              onChange={(e) => {
                const updated = seoPages.map((p) => (p.id === page.id ? { ...p, title: e.target.value } : p));
                setSeoPages(updated);
              }}
              placeholder="Enter title"
            />
          </div>

          <div>
            <label className="admin-form-label">Meta Description</label>
            <textarea
              className="admin-form-input"
              rows={2}
              value={page.meta_description}
              onChange={(e) => {
                const updated = seoPages.map((p) => (p.id === page.id ? { ...p, meta_description: e.target.value } : p));
                setSeoPages(updated);
              }}
              placeholder="Enter description"
            />
          </div>

          <div>
            <label className="admin-form-label">Social Share (OG) Image URL</label>
            <input
              type="text"
              className="admin-form-input"
              placeholder="Enter image URL"
              value={page.og_image_url || ''}
              onChange={(e) => {
                const updated = seoPages.map((p) => (p.id === page.id ? { ...p, og_image_url: e.target.value } : p));
                setSeoPages(updated);
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              id={`noindex_${page.id}`}
              checked={page.noindex === 1}
              onChange={(e) => {
                const updated = seoPages.map((p) => (p.id === page.id ? { ...p, noindex: e.target.checked ? 1 : 0 } : p));
                setSeoPages(updated);
              }}
            />
            <label htmlFor={`noindex_${page.id}`} style={{ fontSize: '13px', color: 'var(--admin-text-main)' }}>
              Exclude from search engines (noindex)
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ padding: '6px 14px', fontSize: '13px' }}
              disabled={savingSeoId === page.id}
              onClick={() => onSaveSeoPage(page)}
            >
              {savingSeoId === page.id ? 'Saving...' : `Save ${page.page_name} SEO`}
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);
