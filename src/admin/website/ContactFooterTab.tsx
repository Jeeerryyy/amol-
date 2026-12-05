import React from 'react';
import { SiteContact, SiteFooter } from './websiteTypes';

export const ContactTab: React.FC<{
  contactData: SiteContact;
  setContactData: React.Dispatch<React.SetStateAction<SiteContact>>;
  savingContact: boolean;
  onSaveContact: (e: React.FormEvent) => void;
}> = ({ contactData, setContactData, savingContact, onSaveContact }) => (
  <div style={{ maxWidth: '720px' }}>
    <form onSubmit={onSaveContact} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: 'var(--admin-text-heading)' }}>Contact Information</h3>

      <div className="admin-grid-2">
        <div>
          <label className="admin-form-label">Primary Phone *</label>
          <input
            type="tel"
            className="admin-form-input"
            value={contactData.phone}
            onChange={(e) => setContactData({ ...contactData, phone: e.target.value })}
            placeholder="Enter your phone number"
            autoComplete="tel"
            required
          />
        </div>
        <div>
          <label className="admin-form-label">Alternate Phone</label>
          <input
            type="tel"
            className="admin-form-input"
            value={contactData.alternate_phone}
            onChange={(e) => setContactData({ ...contactData, alternate_phone: e.target.value })}
            placeholder="Enter your phone number"
            autoComplete="tel"
          />
        </div>
      </div>

      <div className="admin-grid-2">
        <div>
          <label className="admin-form-label">Email Address *</label>
          <input
            type="email"
            className="admin-form-input"
            value={contactData.email}
            onChange={(e) => setContactData({ ...contactData, email: e.target.value })}
            placeholder="Enter your email address"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label className="admin-form-label">WhatsApp Number</label>
          <input
            type="tel"
            className="admin-form-input"
            value={contactData.whatsapp}
            onChange={(e) => setContactData({ ...contactData, whatsapp: e.target.value })}
            placeholder="Enter your phone number"
            autoComplete="tel"
          />
        </div>
      </div>

      <div>
        <label className="admin-form-label">Full Address</label>
        <textarea
          className="admin-form-input"
          rows={2}
          value={contactData.address}
          onChange={(e) => setContactData({ ...contactData, address: e.target.value })}
          placeholder="Enter your address"
        />
      </div>

      <div>
        <label className="admin-form-label">Google Maps Embed URL</label>
        <input
          type="text"
          className="admin-form-input"
          value={contactData.maps_url}
          onChange={(e) => setContactData({ ...contactData, maps_url: e.target.value })}
          placeholder="Enter your website URL"
        />
      </div>

      <h3 style={{ margin: '16px 0 0', fontSize: '18px', color: 'var(--admin-text-heading)' }}>Social Media Profiles</h3>

      <div className="admin-grid-2">
        <div>
          <label className="admin-form-label">Instagram Profile URL</label>
          <input
            type="url"
            className="admin-form-input"
            value={contactData.instagram}
            onChange={(e) => setContactData({ ...contactData, instagram: e.target.value })}
            placeholder="Enter your website URL"
          />
        </div>
        <div>
          <label className="admin-form-label">Facebook Page URL</label>
          <input
            type="url"
            className="admin-form-input"
            value={contactData.facebook}
            onChange={(e) => setContactData({ ...contactData, facebook: e.target.value })}
            placeholder="Enter your website URL"
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={savingContact}>
          {savingContact ? 'Saving...' : 'Save Contact & Social Details'}
        </button>
      </div>
    </form>
  </div>
);

export const FooterTab: React.FC<{
  footerData: SiteFooter;
  setFooterData: React.Dispatch<React.SetStateAction<SiteFooter>>;
  savingFooter: boolean;
  onSaveFooter: (e: React.FormEvent) => void;
}> = ({ footerData, setFooterData, savingFooter, onSaveFooter }) => (
  <div style={{ maxWidth: '720px' }}>
    <form onSubmit={onSaveFooter} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: 'var(--admin-text-heading)' }}>Footer & Compliance Settings</h3>

      <div>
        <label className="admin-form-label">FSSAI License Number</label>
        <input
          type="text"
          className="admin-form-input"
          value={footerData.fssai_license}
          onChange={(e) => setFooterData({ ...footerData, fssai_license: e.target.value })}
          placeholder="Enter license number"
        />
        <span style={{ fontSize: '12px', color: '#888', marginTop: '4px', display: 'block' }}>
          Displayed prominently in the footer alongside FSSAI certification badge.
        </span>
      </div>

      <div>
        <label className="admin-form-label">Opening Hours</label>
        <input
          type="text"
          className="admin-form-input"
          value={footerData.opening_hours}
          onChange={(e) => setFooterData({ ...footerData, opening_hours: e.target.value })}
          placeholder="Enter opening hours"
        />
      </div>

      <div>
        <label className="admin-form-label">Copyright Notice</label>
        <input
          type="text"
          className="admin-form-input"
          value={footerData.copyright_text}
          onChange={(e) => setFooterData({ ...footerData, copyright_text: e.target.value })}
          placeholder="Enter copyright notice"
        />
      </div>

      <div>
        <label className="admin-form-label">Footer Note / Dietary Statement</label>
        <textarea
          className="admin-form-input"
          rows={2}
          value={footerData.note}
          onChange={(e) => setFooterData({ ...footerData, note: e.target.value })}
          placeholder="Enter dietary statement"
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={savingFooter}>
          {savingFooter ? 'Saving...' : 'Save Footer & Compliance'}
        </button>
      </div>
    </form>
  </div>
);
