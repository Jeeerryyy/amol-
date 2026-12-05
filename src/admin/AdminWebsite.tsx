import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { AdminGallery } from './AdminGallery';
import { adminApi, CloudinaryUploadResult } from './adminApi';
import { AdminWebsiteSkeleton } from './AdminSkeleton';
import { optimizeImageUrl } from '../utils/network';
import { sanitizeLegalHtml } from '../utils/sanitize';

interface PopularDish {
  id: string;
  title: string;
  description: string;
  price: string;
  image_url: string;
  image_public_id?: string;
  is_visible: number;
  sort_order: number;
}

interface PopularHeader {
  prefix: string;
  highlight: string;
  subtitle: string;
}

interface GalleryItem {
  id: string;
  url: string;
  public_id?: string;
  alt_text: string;
  caption: string;
  category: string;
  aspect: string;
  is_visible: number;
  sort_order: number;
}

interface SiteContact {
  phone: string;
  alternate_phone: string;
  email: string;
  address: string;
  maps_url: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
}

interface SiteFooter {
  fssai_license: string;
  opening_hours: string;
  copyright_text: string;
  note: string;
}

interface LegalPage {
  id: string;
  title: string;
  content_html: string;
  updated_at: string;
}

interface SeoPage {
  id: string;
  page_name: string;
  title: string;
  meta_description: string;
  og_image_url: string;
  noindex: number;
}

export const AdminWebsite: React.FC<{ requestedTab?: string }> = ({ requestedTab }) => {
  const cachedPops = adminApi.getCached<PopularDish[]>('/popular-dishes');
  const cachedGals = adminApi.getCached<GalleryItem[]>('/gallery');
  const cachedSite = adminApi.getCached<{ contact?: SiteContact; footer?: SiteFooter; popular_header?: PopularHeader }>('/site-content');
  const cachedLegals = adminApi.getCached<LegalPage[]>('/legal-pages');
  const cachedSeos = adminApi.getCached<SeoPage[]>('/seo-pages');
  const cachedDishes = adminApi.getCached<any[]>('/dishes?summary=1') || adminApi.getCached<any[]>('/dishes');
  const hasWarmCache = Boolean(cachedPops || cachedSite || cachedSeos);

  const [activeTab, setActiveTab] = useState<'popular' | 'gallery' | 'contact' | 'footer' | 'legal' | 'seo'>('popular');

  useEffect(() => {
    if (
      requestedTab === 'popular' ||
      requestedTab === 'gallery' ||
      requestedTab === 'contact' ||
      requestedTab === 'footer' ||
      requestedTab === 'legal' ||
      requestedTab === 'seo'
    ) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);
  const [loading, setLoading] = useState(!hasWarmCache);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Popular Dishes state
  const [popularDishes, setPopularDishes] = useState<PopularDish[]>(cachedPops || []);
  const [popularHeader, setPopularHeader] = useState<PopularHeader>(() => {
    const h = cachedSite?.popular_header;
    return {
      prefix: h?.prefix !== undefined ? h.prefix : 'Our',
      highlight: h?.highlight !== undefined ? h.highlight : 'Popular Dishes',
      subtitle: h?.subtitle !== undefined ? h.subtitle : 'SIMPLE INGREDIENTS, MEMORABLE FLAVOURS.',
    };
  });
  const [savingPopularHeader, setSavingPopularHeader] = useState(false);
  const [savingPopDish, setSavingPopDish] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [savingFooter, setSavingFooter] = useState(false);
  const [savingLegal, setSavingLegal] = useState(false);
  const [savingSeoId, setSavingSeoId] = useState<string | null>(null);
  const [isEditingPop, setIsEditingPop] = useState<PopularDish | null>(null);
  const [menuDishes, setMenuDishes] = useState<any[]>(cachedDishes || []);
  const [showDishPicker, setShowDishPicker] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Gallery state
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(cachedGals || []);

  // Contact & Footer state
  const [contactData, setContactData] = useState<SiteContact>(
    cachedSite?.contact || {
      phone: '',
      alternate_phone: '',
      email: '',
      address: '',
      maps_url: '',
      instagram: '',
      facebook: '',
      whatsapp: '',
    }
  );

  const [footerData, setFooterData] = useState<SiteFooter>(
    cachedSite?.footer || {
      fssai_license: '',
      opening_hours: '',
      copyright_text: '',
      note: '',
    }
  );

  // Legal Pages state
  const [legalPages, setLegalPages] = useState<LegalPage[]>(cachedLegals || []);
  const [selectedLegalPage, setSelectedLegalPage] = useState<LegalPage | null>(
    cachedLegals && cachedLegals.length > 0 ? cachedLegals[0] : null
  );

  // SEO state
  const [seoPages, setSeoPages] = useState<SeoPage[]>(cachedSeos || []);

  // Confirm delete modal
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadAllData = async () => {
    if (!hasWarmCache) setLoading(true);
    try {
      const [pops, gals, site, legals, seos, dishes] = await Promise.all([
        adminApi.get<PopularDish[]>('/popular-dishes'),
        adminApi.get<GalleryItem[]>('/gallery'),
        adminApi.get<{ contact?: SiteContact; footer?: SiteFooter; popular_header?: PopularHeader }>('/site-content'),
        adminApi.get<LegalPage[]>('/legal-pages'),
        adminApi.get<SeoPage[]>('/seo-pages'),
        adminApi.get<any[]>('/dishes?summary=1'),
      ]);

      setPopularDishes(pops || []);
      setGalleryItems(gals || []);
      if (site?.contact) setContactData(site.contact);
      if (site?.footer) setFooterData(site.footer);
      if (site?.popular_header) {
        setPopularHeader({
          prefix: site.popular_header.prefix !== undefined ? site.popular_header.prefix : 'Our',
          highlight: site.popular_header.highlight !== undefined ? site.popular_header.highlight : 'Popular Dishes',
          subtitle: site.popular_header.subtitle !== undefined ? site.popular_header.subtitle : 'SIMPLE INGREDIENTS, MEMORABLE FLAVOURS.',
        });
      }
      setLegalPages(legals || []);
      if (legals && legals.length > 0) setSelectedLegalPage(legals[0]);
      setSeoPages(seos || []);
      setMenuDishes(dishes || []);
    } catch (err: any) {
      showToast(err.message || 'Failed to load website content', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // ==========================================================================
  // POPULAR DISHES HANDLERS
  // ==========================================================================
  const handleSavePopularDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditingPop || savingPopDish) return;
    if (!isEditingPop.title.trim()) {
      showToast('Title is required', 'error');
      return;
    }

    setSavingPopDish(true);
    try {
      if (isEditingPop.id.startsWith('new_')) {
        if (popularDishes.length >= 12) {
          showToast('Maximum 12 popular dishes allowed', 'error');
          return;
        }
        await adminApi.post('/popular-dishes', {
          ...isEditingPop,
          sort_order: popularDishes.length + 1,
        });
        showToast('Popular dish added successfully');
      } else {
        await adminApi.put(`/popular-dishes/${isEditingPop.id}`, isEditingPop);
        showToast('Popular dish updated');
      }
      setIsEditingPop(null);
      const updated = await adminApi.get<PopularDish[]>('/popular-dishes');
      setPopularDishes(updated || []);
    } catch (err: any) {
      showToast(err.message || 'Error saving popular dish', 'error');
    } finally {
      setSavingPopDish(false);
    }
  };

  const handleDeletePopularDish = (pop: PopularDish) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Popular Dish',
      message: `Remove "${pop.title}" from the homepage popular dishes section?`,
      onConfirm: async () => {
        try {
          await adminApi.delete(`/popular-dishes/${pop.id}`);
          showToast('Popular dish removed');
          setPopularDishes((prev) => prev.filter((d) => d.id !== pop.id));
        } catch (err: any) {
          showToast(err.message || 'Failed to delete popular dish', 'error');
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  const formatMenuDishPrice = (dish: any) => {
    const raw = dish.price_type === 'single' ? dish.base_price : dish.variants?.[0]?.base_price;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) return '';
    return dish.price_type === 'single' ? `₹${value}` : `From ₹${value}`;
  };

  const handlePickMenuDish = (dish: any) => {
    const coverImage = dish.images && dish.images[0] ? dish.images[0].url : '';
    const coverPubId = dish.images && dish.images[0] ? dish.images[0].public_id : '';
    const priceStr = formatMenuDishPrice(dish);

    setIsEditingPop({
      id: `new_${Date.now()}`,
      title: dish.name,
      description: dish.description || '',
      price: priceStr,
      image_url: coverImage,
      image_public_id: coverPubId,
      is_visible: 1,
      sort_order: popularDishes.length + 1,
    });
    setShowDishPicker(false);
  };

  const handleMovePop = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= popularDishes.length) return;

    const newList = [...popularDishes];
    const [moved] = newList.splice(index, 1);
    newList.splice(targetIndex, 0, moved);

    const batch = newList.map((item, idx) => ({ id: item.id, sort_order: idx + 1 }));
    setPopularDishes(newList);

    try {
      await adminApi.put('/popular-dishes/reorder/batch', { items: batch });
    } catch (err: any) {
      showToast('Reorder failed', 'error');
      loadAllData();
    }
  };

  // Direct Cloudinary Upload for Popular Dish
  const handlePopularDishUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !isEditingPop) return;

    try {
      setUploadProgress(10);
      const file = files[0];
      const res: CloudinaryUploadResult = await adminApi.uploadToCloudinary(
        file,
        'amol-veg-resto/popular',
        (p: number) => setUploadProgress(p)
      );
      setUploadProgress(null);
      setIsEditingPop({
        ...isEditingPop,
        image_url: res.secure_url,
        image_public_id: res.public_id,
      });
      showToast('Photo uploaded');
    } catch (err: any) {
      setUploadProgress(null);
      showToast(err.message || 'Upload failed', 'error');
    }
  };

  const handleSavePopularHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPopularHeader(true);
    try {
      await adminApi.put('/site-content/popular_header', popularHeader);
      showToast('Popular dishes section header updated successfully');
    } catch (err: any) {
      showToast(err.message || 'Failed to update section header', 'error');
    } finally {
      setSavingPopularHeader(false);
    }
  };

  // ==========================================================================
  // CONTACT & FOOTER HANDLERS
  // ==========================================================================
  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingContact) return;
    setSavingContact(true);
    try {
      await adminApi.put('/site-content/contact', contactData);
      showToast('Contact & Social info saved successfully');
    } catch (err: any) {
      showToast(err.message || 'Failed to save contact info', 'error');
    } finally {
      setSavingContact(false);
    }
  };

  const handleSaveFooter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingFooter) return;
    setSavingFooter(true);
    try {
      await adminApi.put('/site-content/footer', footerData);
      showToast('Footer & FSSAI information saved');
    } catch (err: any) {
      showToast(err.message || 'Failed to save footer info', 'error');
    } finally {
      setSavingFooter(false);
    }
  };

  // ==========================================================================
  // LEGAL PAGES HANDLERS
  // ==========================================================================
  const handleSaveLegalPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLegalPage || savingLegal) return;

    setSavingLegal(true);
    try {
      await adminApi.put(`/legal-pages/${selectedLegalPage.id}`, {
        title: selectedLegalPage.title,
        content_html: selectedLegalPage.content_html,
      });
      showToast(`${selectedLegalPage.title} saved and sanitized`);
      const legals = await adminApi.get<LegalPage[]>('/legal-pages');
      setLegalPages(legals || []);
      const refreshed = (legals || []).find((p) => p.id === selectedLegalPage.id);
      if (refreshed) setSelectedLegalPage(refreshed);
    } catch (err: any) {
      showToast(err.message || 'Failed to save legal page', 'error');
    } finally {
      setSavingLegal(false);
    }
  };

  // ==========================================================================
  // SEO PAGES HANDLERS
  // ==========================================================================
  const handleSaveSeoPage = async (page: SeoPage) => {
    if (savingSeoId) return;
    setSavingSeoId(page.id);
    try {
      await adminApi.put(`/seo-pages/${page.id}`, page);
      showToast(`SEO settings for "${page.page_name}" saved`);
    } catch (err: any) {
      showToast(err.message || 'Failed to save SEO settings', 'error');
    } finally {
      setSavingSeoId(null);
    }
  };

  if (loading && !hasWarmCache) {
    return (
      <div className="admin-page-container">
        <AdminWebsiteSkeleton />
      </div>
    );
  }

  return (
    <div className="admin-page-container">
      {notification && (
        <div className={`admin-toast admin-toast-${notification.type}`}>
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="admin-header-row">
        <div>
          <h1 className="admin-page-title">Website Content</h1>
          <p className="admin-page-subtitle">
            Manage public website sections, gallery, contact details, legal policies, and SEO metadata.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs" style={{ marginBottom: '24px' }}>
        <button
          className={`admin-tab ${activeTab === 'popular' ? 'active' : ''}`}
          onClick={() => setActiveTab('popular')}
        >
          Popular Dishes ({popularDishes.length}/12)
        </button>
        <button
          className={`admin-tab ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => setActiveTab('gallery')}
        >
          Gallery ({galleryItems.length})
        </button>
        <button
          className={`admin-tab ${activeTab === 'contact' ? 'active' : ''}`}
          onClick={() => setActiveTab('contact')}
        >
          Contact & Social
        </button>
        <button
          className={`admin-tab ${activeTab === 'footer' ? 'active' : ''}`}
          onClick={() => setActiveTab('footer')}
        >
          Footer & FSSAI
        </button>
        <button
          className={`admin-tab ${activeTab === 'legal' ? 'active' : ''}`}
          onClick={() => setActiveTab('legal')}
        >
          Legal Pages
        </button>
        <button
          className={`admin-tab ${activeTab === 'seo' ? 'active' : ''}`}
          onClick={() => setActiveTab('seo')}
        >
          SEO Metadata
        </button>
      </div>

      {/* =====================================================================
          TAB 1: POPULAR DISHES (Max 12)
          ===================================================================== */}
      {activeTab === 'popular' && (
        <div>
          {/* Section Heading & Subtitle Customizer */}
          <div
            className="admin-content-card"
            style={{
              background: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '24px',
            }}
          >
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 500, color: '#111827' }}>
                Section Heading & Subtitle
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>
                Customize the title and subtitle displayed above the popular dishes on the homepage.
              </p>
            </div>

            <form onSubmit={handleSavePopularHeader} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Title Prefix
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={popularHeader.prefix}
                    onChange={(e) => setPopularHeader({ ...popularHeader, prefix: e.target.value })}
                    placeholder="Enter title prefix"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Title Highlight (Accent Orange)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={popularHeader.highlight}
                    onChange={(e) => setPopularHeader({ ...popularHeader, highlight: e.target.value })}
                    placeholder="Enter title highlight"
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                  Section Subtitle
                </label>
                <input
                  type="text"
                  className="admin-input"
                  value={popularHeader.subtitle}
                  onChange={(e) => setPopularHeader({ ...popularHeader, subtitle: e.target.value })}
                  placeholder="Enter section subtitle"
                />
              </div>

              {/* Live Preview Box */}
              <div
                style={{
                  padding: '20px',
                  background: 'var(--color-cream-card, #fdfaf5)',
                  borderRadius: '6px',
                  border: '1px dashed #d1d5db',
                  textAlign: 'center',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#9ca3af',
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: 500,
                  }}
                >
                  Live Homepage Header Preview
                </span>
                <h2
                  style={{
                    fontFamily: 'Questrial, sans-serif',
                    fontSize: '32px',
                    fontWeight: 400,
                    margin: '0 0 8px',
                    color: '#1a1815',
                    lineHeight: 1.12,
                  }}
                >
                  {popularHeader.prefix ? `${popularHeader.prefix} ` : ''}
                  <span style={{ color: '#d4561a' }}>{popularHeader.highlight}</span>
                </h2>
                <p
                  style={{
                    fontFamily: 'Montserrat, sans-serif',
                    fontSize: '16px',
                    fontWeight: 400,
                    letterSpacing: '0em',
                    color: '#6b7280',
                    margin: 0,
                  }}
                >
                  {popularHeader.subtitle}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={savingPopularHeader}
                >
                  {savingPopularHeader ? 'Saving...' : 'Save Section Header'}
                </button>
              </div>
            </form>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
              Feature up to 12 popular dishes directly on the homepage carousel.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="admin-btn admin-btn-outline"
                disabled={popularDishes.length >= 12}
                onClick={() => setShowDishPicker(true)}
              >
                + Add from Menu Dish
              </button>
              <button
                className="admin-btn admin-btn-primary"
                disabled={popularDishes.length >= 12}
                onClick={() =>
                  setIsEditingPop({
                    id: `new_${Date.now()}`,
                    title: '',
                    description: '',
                    price: '',
                    image_url: '',
                    is_visible: 1,
                    sort_order: popularDishes.length + 1,
                  })
                }
              >
                + Custom Dish
              </button>
            </div>
          </div>

          {popularDishes.length === 0 ? (
            <div className="admin-empty-state">
              <p>No popular dishes added yet.</p>
              <button className="admin-btn admin-btn-primary" onClick={() => setShowDishPicker(true)}>
                Pick a Dish from Menu
              </button>
            </div>
          ) : (
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>Order</th>
                    <th style={{ width: '80px' }}>Image</th>
                    <th>Title & Description</th>
                    <th>Price</th>
                    <th>Visible</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {popularDishes.map((dish, index) => (
                    <tr key={dish.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <button
                            className="admin-btn-icon"
                            disabled={index === 0}
                            onClick={() => handleMovePop(index, 'up')}
                            title="Move Up"
                          >
                            ▲
                          </button>
                          <button
                            className="admin-btn-icon"
                            disabled={index === popularDishes.length - 1}
                            onClick={() => handleMovePop(index, 'down')}
                            title="Move Down"
                          >
                            ▼
                          </button>
                        </div>
                      </td>
                      <td>
                        {dish.image_url ? (
                          <img
                            src={optimizeImageUrl(dish.image_url, 200)}
                            alt={dish.title}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                        ) : (
                          <div style={{ width: '60px', height: '60px', background: '#eee', borderRadius: '6px' }} />
                        )}
                      </td>
                      <td>
                        <strong>{dish.title}</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#666' }}>{dish.description}</p>
                      </td>
                      <td>
                        <span style={{ fontWeight: 'bold', color: 'var(--admin-primary-action)' }}>{dish.price}</span>
                      </td>
                      <td>
                        <span className={`admin-badge ${dish.is_visible ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
                          {dish.is_visible ? 'Visible' : 'Hidden'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button className="admin-btn admin-btn-outline" onClick={() => setIsEditingPop(dish)}>
                            Edit
                          </button>
                          <button className="admin-btn admin-btn-danger" onClick={() => handleDeletePopularDish(dish)}>
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Dish Picker Modal */}
          {showDishPicker && (
            <div className="admin-modal-backdrop">
              <div className="admin-modal" style={{ maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
                <div className="admin-modal-header">
                  <h3 className="admin-modal-title">Select Dish from Menu</h3>
                  <button className="admin-close-btn" onClick={() => setShowDishPicker(false)}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ padding: '16px 0' }}>
                  <p style={{ fontSize: '13px', color: '#666', marginBottom: '12px' }}>
                    Click any menu dish to feature it on the homepage:
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {menuDishes.map((dish) => (
                      <div
                        key={dish.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px',
                          border: '1px solid var(--admin-border)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          background: '#fff',
                        }}
                        onClick={() => handlePickMenuDish(dish)}
                      >
                        {dish.images?.[0]?.url ? (
                          <img
                            src={optimizeImageUrl(dish.images[0].url, 160)}
                            alt={dish.name}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '4px' }}
                          />
                        ) : (
                          <div style={{ width: '48px', height: '48px', background: 'var(--admin-surface-subtle)', borderRadius: '4px' }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <strong style={{ fontSize: '14px', color: 'var(--admin-text-main)' }}>{dish.name}</strong>
                          <div style={{ fontSize: '12px', color: '#888' }}>
                            {formatMenuDishPrice(dish) || (dish.price_type === 'single' ? 'Price not set' : 'Variants')}
                          </div>
                        </div>
                        <button className="admin-btn admin-btn-outline" style={{ padding: '4px 10px', fontSize: '12px' }}>
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Edit Popular Dish Modal */}
          {isEditingPop && (
            <div className="admin-modal-backdrop">
              <div className="admin-modal" style={{ maxWidth: '520px' }}>
                <div className="admin-modal-header">
                  <h3 className="admin-modal-title">
                    {isEditingPop.id.startsWith('new_') ? 'Add Popular Dish' : 'Edit Popular Dish'}
                  </h3>
                  <button className="admin-close-btn" onClick={() => setIsEditingPop(null)}>
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleSavePopularDish} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label className="admin-form-label">Dish Title *</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={isEditingPop.title}
                      onChange={(e) => setIsEditingPop({ ...isEditingPop, title: e.target.value })}
                      placeholder="Enter dish title"
                      required
                    />
                  </div>

                  <div>
                    <label className="admin-form-label">Description / Tagline</label>
                    <textarea
                      className="admin-form-input"
                      rows={2}
                      value={isEditingPop.description}
                      onChange={(e) => setIsEditingPop({ ...isEditingPop, description: e.target.value })}
                      placeholder="Enter description"
                    />
                  </div>

                  <div className="admin-grid-2">
                    <div>
                      <label className="admin-form-label">Display Price *</label>
                      <input
                        type="text"
                        className="admin-form-input"
                        placeholder="Enter the amount"
                        value={isEditingPop.price}
                        onChange={(e) => setIsEditingPop({ ...isEditingPop, price: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="admin-form-label">Visibility</label>
                      <select
                        className="admin-form-input"
                        value={isEditingPop.is_visible}
                        onChange={(e) => setIsEditingPop({ ...isEditingPop, is_visible: Number(e.target.value) })}
                      >
                        <option value={1}>Visible</option>
                        <option value={0}>Hidden</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="admin-form-label">Dish Photo URL or Upload</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      style={{ marginBottom: '8px' }}
                      placeholder="Enter image URL"
                      value={isEditingPop.image_url}
                      onChange={(e) => setIsEditingPop({ ...isEditingPop, image_url: e.target.value })}
                    />
                    {isEditingPop.image_url ? (
                      <div style={{ position: 'relative', width: '100%', height: '140px', marginBottom: '8px' }}>
                        <img
                          src={optimizeImageUrl(isEditingPop.image_url, 640)}
                          alt="Preview"
                          decoding="async"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          style={{ position: 'absolute', top: '8px', right: '8px', padding: '4px 8px', fontSize: '11px' }}
                          onClick={() => setIsEditingPop({ ...isEditingPop, image_url: '', image_public_id: '' })}
                        >
                          Remove Photo
                        </button>
                      </div>
                    ) : null}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePopularDishUpload}
                      style={{ fontSize: '13px' }}
                    />
                    {uploadProgress !== null && (
                      <div style={{ marginTop: '6px' }}>
                        <div style={{ height: '6px', background: '#eee', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${uploadProgress}%`, background: 'var(--admin-primary-action)' }} />
                        </div>
                        <span style={{ fontSize: '12px', color: '#666' }}>Uploading {uploadProgress}%...</span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                    <button type="button" className="admin-btn admin-btn-outline" disabled={savingPopDish} onClick={() => setIsEditingPop(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="admin-btn admin-btn-primary" disabled={savingPopDish}>
                      {savingPopDish ? 'Saving...' : 'Save Popular Dish'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: GALLERY (Synced live with public website)
          ===================================================================== */}
      {activeTab === 'gallery' && (
        <AdminGallery embedded />
      )}

      {/* =====================================================================
          TAB 3: CONTACT & SOCIAL
          ===================================================================== */}
      {activeTab === 'contact' && (
        <div style={{ maxWidth: '720px' }}>
          <form onSubmit={handleSaveContact} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
      )}

      {/* =====================================================================
          TAB 4: FOOTER & FSSAI
          ===================================================================== */}
      {activeTab === 'footer' && (
        <div style={{ maxWidth: '720px' }}>
          <form onSubmit={handleSaveFooter} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
      )}

      {/* =====================================================================
          TAB 5: LEGAL PAGES
          ===================================================================== */}
      {activeTab === 'legal' && (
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
            <form onSubmit={handleSaveLegalPage} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
      )}

      {/* =====================================================================
          TAB 6: SEO METADATA
          ===================================================================== */}
      {activeTab === 'seo' && (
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
                    onClick={() => handleSaveSeoPage(page)}
                  >
                    {savingSeoId === page.id ? 'Saving...' : `Save ${page.page_name} SEO`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" style={{ maxWidth: '420px' }}>
            <h3 className="admin-modal-title">{confirmDialog.title}</h3>
            <p style={{ margin: '12px 0 20px', fontSize: '14px', color: '#666', lineHeight: 1.5 }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="admin-btn admin-btn-outline" onClick={() => setConfirmDialog(null)}>
                Cancel
              </button>
              <button className="admin-btn admin-btn-danger" onClick={confirmDialog.onConfirm}>
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
