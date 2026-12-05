import React, { useState, useEffect } from 'react';
import { AdminGallery } from './AdminGallery';
import { adminApi, CloudinaryUploadResult } from './adminApi';
import { AdminWebsiteSkeleton } from './AdminSkeleton';
import {
  GalleryItem,
  LegalPage,
  PopularDish,
  PopularHeader,
  SeoPage,
  SiteContact,
  SiteFooter,
} from './website/websiteTypes';
import { PopularDishesTab } from './website/PopularDishesTab';
import { ContactTab, FooterTab } from './website/ContactFooterTab';
import { LegalTab, SeoTab } from './website/LegalSeoTab';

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

      {activeTab === 'popular' && (
        <PopularDishesTab
          popularDishes={popularDishes}
          popularHeader={popularHeader}
          setPopularHeader={setPopularHeader}
          savingPopularHeader={savingPopularHeader}
          onSavePopularHeader={handleSavePopularHeader}
          showDishPicker={showDishPicker}
          setShowDishPicker={setShowDishPicker}
          menuDishes={menuDishes}
          formatMenuDishPrice={formatMenuDishPrice}
          onPickMenuDish={handlePickMenuDish}
          onMovePop={handleMovePop}
          isEditingPop={isEditingPop}
          setIsEditingPop={setIsEditingPop}
          savingPopDish={savingPopDish}
          onSavePopularDish={handleSavePopularDish}
          onDeletePopularDish={handleDeletePopularDish}
          uploadProgress={uploadProgress}
          onPopularDishUpload={handlePopularDishUpload}
        />
      )}

      {activeTab === 'gallery' && <AdminGallery embedded />}

      {activeTab === 'contact' && (
        <ContactTab
          contactData={contactData}
          setContactData={setContactData}
          savingContact={savingContact}
          onSaveContact={handleSaveContact}
        />
      )}

      {activeTab === 'footer' && (
        <FooterTab
          footerData={footerData}
          setFooterData={setFooterData}
          savingFooter={savingFooter}
          onSaveFooter={handleSaveFooter}
        />
      )}

      {activeTab === 'legal' && (
        <LegalTab
          legalPages={legalPages}
          selectedLegalPage={selectedLegalPage}
          setSelectedLegalPage={setSelectedLegalPage}
          savingLegal={savingLegal}
          onSaveLegalPage={handleSaveLegalPage}
        />
      )}

      {activeTab === 'seo' && (
        <SeoTab
          seoPages={seoPages}
          setSeoPages={setSeoPages}
          savingSeoId={savingSeoId}
          onSaveSeoPage={handleSaveSeoPage}
        />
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
