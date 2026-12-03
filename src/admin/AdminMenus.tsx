import React, { useState, useEffect } from 'react';
import { adminFetch, uploadToCloudinary } from './adminApi';
import {
  UtensilsCrossed,
  Plus,
  Search,
  Copy,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Video,
  Check,
  ArrowUp,
  ArrowDown,
  Layers,
  Sliders,
} from 'lucide-react';
import { MenuVideoPanel } from './menus/MenuVideoPanel';
import { MenuButtonsPanel } from './menus/MenuButtonsPanel';
import { MenuDishModal } from './menus/MenuDishModal';
import { MenuCategoryModals } from './menus/MenuCategoryModals';
import { MenuButtonModal } from './menus/MenuButtonModal';

export const AdminMenus: React.FC = () => {
  const [activeMenuTab, setActiveMenuTab] = useState<'dishes' | 'categories' | 'video' | 'buttons'>('dishes');
  const [menuScopeFilter, setMenuScopeFilter] = useState<'all' | 'main' | 'special'>('all');

  // Categories & Dishes state
  const [categories, setCategories] = useState<any[]>([]);
  const [dishes, setDishes] = useState<any[]>([]);
  const [pricingSettings, setPricingSettings] = useState<{ markup: number; rounding: number }>({ markup: 10, rounding: 1 });
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string>('');

  // Menu Buttons state
  const [buttons, setButtons] = useState<any[]>([]);
  const [isButtonModalOpen, setIsButtonModalOpen] = useState<boolean>(false);
  const [editingButton, setEditingButton] = useState<any | null>(null);
  const [buttonForm, setButtonForm] = useState<{
    id?: string;
    type: string;
    label: string;
    url: string;
    phone: string;
    bg_color: string;
    hover_color: string;
    is_enabled: number;
    sort_order: number;
  }>({
    type: 'whatsapp',
    label: 'Order via WhatsApp',
    url: '',
    phone: '+91 72496 64983',
    bg_color: '#1E7B46',
    hover_color: '#EA580C',
    is_enabled: 1,
    sort_order: 1,
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [availFilter, setAvailFilter] = useState<string>('');
  const [visFilter, setVisFilter] = useState<string>('');

  // Selected dishes for bulk actions
  const [selectedDishIds, setSelectedDishIds] = useState<string[]>([]);

  // Dish Editor Drawer
  const [isDishDrawerOpen, setIsDishDrawerOpen] = useState<boolean>(false);
  const [editingDish, setEditingDish] = useState<any | null>(null);
  const [dishForm, setDishForm] = useState<any>({
    name: '',
    description: '',
    category_id: '',
    serving_note: '',
    price_type: 'single',
    base_price: '' as any,
    special_price_override: null,
    variants: [],
    images: [],
    tags: ['veg'],
    spice_level: 'none',
    badges: [],
    is_available: 1,
    is_visible: 1,
    scope: 'both',
  });
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Category Editor Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState<boolean>(false);
  const [catForm, setCatForm] = useState<{ id?: string; name: string; description: string; visible: boolean }>({
    name: '',
    description: '',
    visible: true,
  });

  // Category Delete with Choice Modal
  const [deleteCatChoice, setDeleteCatChoice] = useState<{ catId: string; dishCount: number } | null>(null);
  const [reassignTargetCat, setReassignTargetCat] = useState<string>('');

  // Video Management State
  const [menuData, setMenuData] = useState<any[]>([]);
  const [selectedMenuForVideo, setSelectedMenuForVideo] = useState<'main' | 'special'>('main');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cats, dishList, pSettings, menus, btnList] = await Promise.all([
        adminFetch('/api/admin/categories'),
        adminFetch('/api/admin/dishes'),
        adminFetch('/api/admin/settings'),
        adminFetch('/api/admin/menus'),
        adminFetch('/api/admin/menu-buttons'),
      ]);
      setCategories(cats);
      setDishes(dishList);
      setPricingSettings({
        markup: pSettings.special_markup_percent,
        rounding: pSettings.rounding_step,
      });
      setMenuData(menus);
      setButtons(btnList || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadButtons = async () => {
    try {
      const btnList = await adminFetch('/api/admin/menu-buttons');
      if (Array.isArray(btnList)) {
        setButtons(btnList);
      }
    } catch (err) {
      console.error('Failed to reload menu buttons:', err);
    }
  };

  const handleButtonTypeChange = (newType: string) => {
    const presets: Record<string, { label: string; bg_color: string; hover_color: string; url?: string; phone?: string }> = {
      whatsapp: { label: 'Order via WhatsApp', bg_color: '#1E7B46', hover_color: '#EA580C', phone: '+91 72496 64983' },
      call_waiter: { label: 'Call Waiter', bg_color: '#FAF4EC', hover_color: '#EADECF' },
      zomato: { label: 'Order on Zomato', bg_color: '#E23744', hover_color: '#B81D29', url: 'https://www.zomato.com/solapur' },
      swiggy: { label: 'Order on Swiggy', bg_color: '#FC8019', hover_color: '#D8660C', url: 'https://www.swiggy.com/restaurants' },
      custom: { label: 'Explore More', bg_color: '#1F2937', hover_color: '#EA580C', url: 'https://amolresto.com' },
    };

    const preset = presets[newType] || presets.custom;
    setButtonForm((prev) => ({
      ...prev,
      type: newType,
      label: preset.label,
      bg_color: preset.bg_color,
      hover_color: preset.hover_color,
      url: preset.url || '',
      phone: preset.phone || '',
    }));
  };

  const handleOpenCreateButton = () => {
    setEditingButton(null);
    setButtonForm({
      type: 'zomato',
      label: 'Order on Zomato',
      url: 'https://www.zomato.com/solapur',
      phone: '',
      bg_color: '#E23744',
      hover_color: '#B81D29',
      is_enabled: 1,
      sort_order: buttons.length + 1,
    });
    setIsButtonModalOpen(true);
  };

  const handleOpenEditButton = (btn: any) => {
    setEditingButton(btn);
    setButtonForm({
      id: btn.id,
      type: btn.type,
      label: btn.label,
      url: btn.url || '',
      phone: btn.phone || '',
      bg_color: btn.bg_color || '#1F2937',
      hover_color: btn.hover_color || '#EA580C',
      is_enabled: btn.is_enabled ? 1 : 0,
      sort_order: btn.sort_order || 0,
    });
    setIsButtonModalOpen(true);
  };

  const handleSaveButton = async () => {
    if (!buttonForm.label.trim()) {
      showToast('Button label is required');
      return;
    }
    try {
      if (editingButton) {
        const updated = await adminFetch(`/api/admin/menu-buttons/${editingButton.id}`, {
          method: 'PUT',
          body: JSON.stringify(buttonForm),
        });
        setButtons(prev => prev.map(b => (b.id === editingButton.id ? (updated || { ...b, ...buttonForm }) : b)));
        showToast('Action button updated successfully');
      } else {
        const created = await adminFetch('/api/admin/menu-buttons', {
          method: 'POST',
          body: JSON.stringify(buttonForm),
        });
        setButtons(prev => [...prev, created || { ...buttonForm, id: `btn_${Date.now()}` }]);
        showToast('Action button created successfully');
      }
      setIsButtonModalOpen(false);
      loadButtons();
    } catch (err: any) {
      showToast(err.message || 'Failed to save action button');
    }
  };

  const handleDeleteButton = async (btnId: string) => {
    if (!window.confirm('Are you sure you want to delete this action button?')) return;
    const previous = [...buttons];
    setButtons(prev => prev.filter(b => b.id !== btnId));
    showToast('Action button removed');
    try {
      await adminFetch(`/api/admin/menu-buttons/${btnId}`, {
        method: 'DELETE',
      });
      loadButtons();
    } catch (err: any) {
      setButtons(previous);
      showToast(err.message || 'Failed to delete action button');
    }
  };

  const handleToggleEnableButton = async (btn: any) => {
    const nextEnabled = btn.is_enabled ? 0 : 1;
    // Optimistic toggle - instant UI update without page flash
    setButtons(prev => prev.map(b => (b.id === btn.id ? { ...b, is_enabled: nextEnabled } : b)));
    showToast(`Button ${nextEnabled ? 'enabled' : 'hidden'}`);
    try {
      await adminFetch(`/api/admin/menu-buttons/${btn.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_enabled: nextEnabled }),
      });
      loadButtons();
    } catch (err: any) {
      // Revert on error
      setButtons(prev => prev.map(b => (b.id === btn.id ? { ...b, is_enabled: btn.is_enabled } : b)));
      showToast(err.message || 'Failed to toggle button status');
    }
  };

  const handleReorderButton = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= buttons.length) return;

    const previous = [...buttons];
    const newButtons = [...buttons];
    const temp = newButtons[index];
    newButtons[index] = newButtons[targetIndex];
    newButtons[targetIndex] = temp;

    const reorderedWithSort = newButtons.map((b, idx) => ({
      ...b,
      sort_order: idx + 1,
    }));

    setButtons(reorderedWithSort);

    try {
      await adminFetch('/api/admin/menu-buttons/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({
          items: reorderedWithSort.map(b => ({ id: b.id, sort_order: b.sort_order }))
        }),
      });
      showToast('Buttons reordered');
    } catch (err: any) {
      setButtons(previous);
      showToast(err.message || 'Failed to reorder buttons');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Filtered dishes
  const filteredDishes = dishes.filter((d) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = d.name?.toLowerCase().includes(q);
      const matchDesc = d.description?.toLowerCase().includes(q);
      if (!matchName && !matchDesc) return false;
    }
    if (categoryFilter && d.category_id !== categoryFilter) return false;
    if (menuScopeFilter === 'main' && d.scope === 'special_only') return false;
    if (menuScopeFilter === 'special' && d.scope !== 'both' && d.scope !== 'special_only') return false;
    if (availFilter !== '' && String(d.is_available) !== availFilter) return false;
    if (visFilter !== '' && String(d.is_visible) !== visFilter) return false;
    return true;
  });

  // Open Dish Drawer for Create
  const handleOpenCreateDish = () => {
    setEditingDish(null);
    setDishForm({
      name: '',
      description: '',
      category_id: '',
      serving_note: '',
      price_type: 'single',
      base_price: '' as any,
      special_price_override: null,
      variants: [],
      images: [],
      tags: ['veg'],
      spice_level: 'none',
      badges: [],
      is_available: 1,
      is_visible: 1,
      scope: 'both',
    });
    setIsDishDrawerOpen(true);
  };

  // Open Dish Drawer for Edit
  const handleOpenEditDish = (dish: any) => {
    setEditingDish(dish);
    setDishForm({
      ...dish,
      variants: dish.variants?.length ? dish.variants : [],
      images: dish.images || [],
    });
    setIsDishDrawerOpen(true);
  };

  // Save Dish
  const handleSaveDish = async () => {
    if (!dishForm.name.trim()) return alert('Dish name is required');
    if (!dishForm.category_id) return alert('Category is required');

    if (dishForm.price_type === 'single') {
      if (isNaN(Number(dishForm.base_price)) || Number(dishForm.base_price) <= 0) {
        return alert('Dish price must be a positive number greater than 0');
      }
    } else if (dishForm.price_type === 'variants') {
      if (!dishForm.variants || dishForm.variants.length === 0) {
        return alert('At least one variant is required');
      }
      for (const v of dishForm.variants) {
        if (isNaN(Number(v.base_price)) || Number(v.base_price) <= 0) {
          return alert(`Price for variant "${v.label}" must be greater than 0`);
        }
      }
    }

    try {
      if (editingDish) {
        await adminFetch(`/api/admin/dishes/${editingDish.id}`, {
          method: 'PUT',
          body: JSON.stringify(dishForm),
        });
        showToast(`Updated "${dishForm.name}"`);
      } else {
        await adminFetch('/api/admin/dishes', {
          method: 'POST',
          body: JSON.stringify(dishForm),
        });
        showToast(`Created dish "${dishForm.name}"`);
      }
      setIsDishDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Failed to save dish');
    }
  };

  // Duplicate Dish
  const handleDuplicateDish = async (dishId: string) => {
    try {
      await adminFetch(`/api/admin/dishes/${dishId}/duplicate`, { method: 'POST' });
      showToast('Dish duplicated successfully');
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Duplicate failed');
    }
  };

  // Delete Dish
  const handleDeleteDish = async (dishId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await adminFetch(`/api/admin/dishes/${dishId}`, { method: 'DELETE' });
      showToast(`Deleted "${name}"`);
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Delete failed');
    }
  };

  // Toggle Availability
  const handleToggleAvailable = async (dish: any) => {
    const updated = dish.is_available === 1 ? 0 : 1;
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...dish, is_available: updated }),
      });
      showToast(`Marked "${dish.name}" ${updated ? 'Available' : 'Sold Out'}`);
      loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Toggle Visibility
  const handleToggleVisible = async (dish: any) => {
    const updated = dish.is_visible === 1 ? 0 : 1;
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...dish, is_visible: updated }),
      });
      showToast(`Marked "${dish.name}" ${updated ? 'Visible' : 'Hidden'}`);
      loadAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Dish Image Upload via Cloudinary
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (dishForm.images.length >= 5) {
      return alert('Maximum 5 images allowed per dish.');
    }

    setUploadingImage(true);
    setUploadProgress(10);

    try {
      const file = files[0];
      const uploaded = await uploadToCloudinary({
        file,
        folder: 'restaurant/dishes',
        resourceType: 'image',
        onProgress: (pct: number) => setUploadProgress(pct),
      });

      const newImages = [...dishForm.images, { url: uploaded.url, public_id: uploaded.public_id }];
      setDishForm({ ...dishForm, images: newImages });
      showToast('Image uploaded successfully.');
    } catch (err: any) {
      alert(err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      setUploadProgress(0);
    }
  };

  // Remove Dish Image
  const handleRemoveImage = (idx: number) => {
    const updated = dishForm.images.filter((_: any, i: number) => i !== idx);
    setDishForm({ ...dishForm, images: updated });
  };

  // Bulk Actions
  const handleBulkAction = async (action: string, value?: any) => {
    if (selectedDishIds.length === 0) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedDishIds.length} dishes?`)) return;

    try {
      await adminFetch('/api/admin/dishes/bulk', {
        method: 'POST',
        body: JSON.stringify({ action, dishIds: selectedDishIds, value }),
      });
      showToast(`Bulk action applied to ${selectedDishIds.length} items`);
      setSelectedDishIds([]);
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Bulk action failed');
    }
  };

  // Reorder dishes up/down
  const handleMoveDishOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= filteredDishes.length) return;

    const current = filteredDishes[index];
    const target = filteredDishes[targetIndex];

    const items = [
      { id: current.id, sort_order: target.sort_order || targetIndex },
      { id: target.id, sort_order: current.sort_order || index },
    ];

    try {
      await adminFetch('/api/admin/dishes/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
      loadAll();
    } catch (err) {
      console.error(err);
    }
  };

  // Categories CRUD
  const handleSaveCategory = async () => {
    if (!catForm.name.trim()) return alert('Category name is required');
    try {
      if (catForm.id) {
        await adminFetch(`/api/admin/categories/${catForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(catForm),
        });
        showToast(`Updated category "${catForm.name}"`);
      } else {
        await adminFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(catForm),
        });
        showToast(`Added category "${catForm.name}"`);
      }
      setIsCatModalOpen(false);
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (cat: any) => {
    try {
      const res = await adminFetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      if (res.success) {
        showToast(`Category "${cat.name}" deleted.`);
        loadAll();
      }
    } catch (err: any) {
      // If category has dishes, server returns 400 requiring choice
      const count = dishes.filter((d) => d.category_id === cat.id).length;
      setDeleteCatChoice({ catId: cat.id, dishCount: count });
      setReassignTargetCat(categories.find((c) => c.id !== cat.id)?.id || '');
    }
  };

  const handleConfirmCategoryChoice = async (deleteDishesToo: boolean) => {
    if (!deleteCatChoice) return;
    try {
      const url = deleteDishesToo
        ? `/api/admin/categories/${deleteCatChoice.catId}?deleteDishes=true`
        : `/api/admin/categories/${deleteCatChoice.catId}?reassignToCategoryId=${reassignTargetCat}`;

      await adminFetch(url, { method: 'DELETE' });
      showToast('Category and dishes processed.');
      setDeleteCatChoice(null);
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    }
  };

  // Reorder Categories
  const handleMoveCategoryOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const current = categories[index];
    const target = categories[targetIndex];

    const items = [
      { id: current.id, sort_order: target.sort_order || targetIndex },
      { id: target.id, sort_order: current.sort_order || index },
    ];

    try {
      await adminFetch('/api/admin/categories/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
      loadAll();
    } catch (err) {
      console.error(err);
    }
  };

  // Video Management Update
  const [videoTitle, setVideoTitle] = useState('');
  const [videoSubtitle, setVideoSubtitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPublicId, setVideoPublicId] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterPublicId, setPosterPublicId] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);

  useEffect(() => {
    const m = menuData.find((item) => item.id === selectedMenuForVideo);
    if (m) {
      setVideoTitle(m.title || '');
      setVideoSubtitle(m.subtitle || '');
      setVideoUrl(m.video_url || '');
      setVideoPublicId(m.video_public_id || '');
      setPosterUrl(m.poster_url || '');
      setPosterPublicId(m.poster_public_id || '');
    }
  }, [selectedMenuForVideo, menuData]);

  const handleSaveMenuVideo = async () => {
    try {
      await adminFetch(`/api/admin/menus/${selectedMenuForVideo}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: videoTitle,
          subtitle: videoSubtitle,
          video_url: videoUrl,
          video_public_id: videoPublicId,
          poster_url: posterUrl,
          poster_public_id: posterPublicId,
        }),
      });
      showToast('Menu video & titles updated.');
      loadAll();
    } catch (err: any) {
      alert(err.message || 'Failed to update menu video');
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingVideo(true);

    try {
      const res = await uploadToCloudinary({
        file: files[0],
        folder: 'restaurant/menu',
        resourceType: 'video',
      });
      setVideoUrl(res.url);
      setVideoPublicId(res.public_id);
      showToast('Video uploaded. Remember to click Save.');
    } catch (err: any) {
      alert(err.message || 'Video upload failed');
    } finally {
      setUploadingVideo(false);
    }
  };

  // Special Price Preview Helper
  const previewSpecialPrice =
    dishForm.scope === 'special_only'
      ? Number(dishForm.base_price) || 0
      : dishForm.special_price_override !== null && dishForm.special_price_override !== ''
      ? Number(dishForm.special_price_override)
      : Math.round(
          (Number(dishForm.base_price) * (1 + pricingSettings.markup / 100)) / pricingSettings.rounding
        ) * pricingSettings.rounding;

  return (
    <div>
      {/* Page Header */}
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h1 className="admin-page-title">Menus Management</h1>
          <p className="admin-page-subtitle">
            Manage Dishes, Shared Categories & Hero Video for Main & Special Menus
          </p>
        </div>

        <div className="admin-page-header-actions">
          {activeMenuTab === 'dishes' && (
            <button type="button" className="admin-btn admin-btn-primary" onClick={handleOpenCreateDish}>
              <Plus size={16} />
              <span>Create Dish</span>
            </button>
          )}
          {activeMenuTab === 'categories' && (
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => {
                setCatForm({ name: '', description: '', visible: true });
                setIsCatModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Add Category</span>
            </button>
          )}
          {activeMenuTab === 'buttons' && (
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={handleOpenCreateButton}
            >
              <Plus size={16} />
              <span>Add Button</span>
            </button>
          )}
        </div>
      </div>

      {toastMsg && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--admin-success-soft)',
            color: 'var(--admin-success)',
            borderRadius: 'var(--admin-radius-md)',
            marginBottom: '18px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Check size={18} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TOP TABS: DISHES | CATEGORIES | MENU VIDEO | BUTTONS */}
      <div className="admin-tabs-row">
        <button
          type="button"
          className={`admin-tab-btn ${activeMenuTab === 'dishes' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('dishes')}
        >
          <UtensilsCrossed size={16} />
          <span>Dishes List ({dishes.length})</span>
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeMenuTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('categories')}
        >
          <Layers size={16} />
          <span>Shared Categories ({categories.length})</span>
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeMenuTab === 'video' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('video')}
        >
          <Video size={16} />
          <span>Menu Video & Headers</span>
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeMenuTab === 'buttons' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('buttons')}
        >
          <Sliders size={16} />
          <span>Menu Buttons ({buttons.length})</span>
        </button>
      </div>

      {/* TAB 1: DISHES */}
      {activeMenuTab === 'dishes' && (
        <div>
          {/* Filters & Search Toolbar */}
          <div
            className="admin-card"
            style={{ padding: '14px 16px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', width: '100%', boxSizing: 'border-box' }}
          >
            {/* Search */}
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="admin-input"
                style={{ paddingLeft: '38px', minHeight: '38px' }}
              />
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--admin-text-dim)',
                }}
              />
            </div>

            {/* Scope Filter */}
            <select
              value={menuScopeFilter}
              onChange={(e: any) => setMenuScopeFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '0 1 130px', minWidth: '115px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="all">All Menus</option>
              <option value="main">Main Menu Only</option>
              <option value="special">Special Menu Only</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '0 1 150px', minWidth: '125px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Availability Filter */}
            <select
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '0 1 130px', minWidth: '115px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="">All Availability</option>
              <option value="1">Available</option>
              <option value="0">Sold Out</option>
            </select>

            {/* Visibility Filter */}
            <select
              value={visFilter}
              onChange={(e) => setVisFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '0 1 120px', minWidth: '110px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="">All Visibility</option>
              <option value="1">Visible</option>
              <option value="0">Hidden</option>
            </select>
          </div>

          {loading && dishes.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--admin-text-muted)' }}>
              <p>Loading dishes...</p>
            </div>
          )}

          {/* Bulk Actions Bar if items selected */}
          {selectedDishIds.length > 0 && (
            <div
              style={{
                backgroundColor: 'var(--admin-text-main)',
                color: '#FFFFFF',
                padding: '12px 18px',
                borderRadius: 'var(--admin-radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 500 }}>
                {selectedDishIds.length} dish(es) selected
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => handleBulkAction('set_available', true)}
                >
                  Mark Available
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => handleBulkAction('set_available', false)}
                >
                  Mark Sold Out
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => handleBulkAction('set_visible', true)}
                >
                  Show
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => handleBulkAction('set_visible', false)}
                >
                  Hide
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() => handleBulkAction('delete')}
                >
                  Delete Selected
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  style={{ color: '#FFFFFF' }}
                  onClick={() => setSelectedDishIds([])}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Dishes Table */}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={selectedDishIds.length === filteredDishes.length && filteredDishes.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedDishIds(filteredDishes.map((d) => d.id));
                        else setSelectedDishIds([]);
                      }}
                    />
                  </th>
                  <th style={{ width: '56px' }}>Photo</th>
                  <th>Name & Badges</th>
                  <th>Category</th>
                  <th>Main Price</th>
                  <th>Special Price</th>
                  <th>Scope</th>
                  <th style={{ textAlign: 'center' }}>Available</th>
                  <th style={{ textAlign: 'center' }}>Visible</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDishes.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '40px', color: 'var(--admin-text-muted)' }}>
                      No dishes match current filters.
                    </td>
                  </tr>
                ) : (
                  filteredDishes.map((dish, idx) => {
                    const catName = categories.find((c) => c.id === dish.category_id)?.name || dish.category_id;
                    const imgUrl = dish.images?.[0]?.url || '/logo.png';
                    const isSelected = selectedDishIds.includes(dish.id);

                    return (
                      <tr key={dish.id} style={{ opacity: dish.is_visible ? 1 : 0.6 }}>
                        <td>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedDishIds([...selectedDishIds, dish.id]);
                              else setSelectedDishIds(selectedDishIds.filter((id) => id !== dish.id));
                            }}
                          />
                        </td>
                        <td>
                          <img
                            src={imgUrl}
                            alt=""
                            style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'contain', backgroundColor: '#F8EFE4' }}
                            onError={(e: any) => (e.target.src = '/logo.png')}
                          />
                        </td>
                        <td>
                          <div style={{ fontWeight: 650, color: 'var(--admin-text-main)' }}>
                            {dish.name}
                          </div>
                          <div style={{ display: 'flex', gap: '4px', marginTop: '3px', flexWrap: 'wrap' }}>
                            {dish.badges?.map((b: string) => (
                              <span key={b} className="admin-badge admin-badge-success" style={{ fontSize: '10.5px' }}>
                                {b}
                              </span>
                            ))}
                            {dish.tags?.includes('jain') && (
                              <span className="admin-badge admin-badge-neutral" style={{ fontSize: '10.5px', color: '#2E7D32' }}>
                                Jain
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ color: 'var(--admin-text-muted)', fontSize: '13px' }}>{catName}</td>
                        <td style={{ fontWeight: 500 }}>
                          {dish.scope === 'special_only' ? (
                            <span style={{ color: 'var(--admin-text-dim)' }}>—</span>
                          ) : (
                            `₹ ${dish.base_price}`
                          )}
                        </td>
                        <td style={{ fontWeight: 500, color: 'var(--admin-accent)' }}>
                          ₹ {dish.special_price}
                          {dish.special_price_override !== null && (
                            <span style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginLeft: '4px' }}>
                              (Manual)
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`admin-badge ${dish.scope === 'special_only' ? 'admin-badge-neutral' : 'admin-badge-success'}`}
                            style={{ fontSize: '11px' }}
                          >
                            {dish.scope === 'both' ? 'Both' : 'Special Only'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleAvailable(dish)}
                            className={`admin-badge ${dish.is_available ? 'admin-badge-success' : 'admin-badge-danger'}`}
                            style={{ cursor: 'pointer', border: 'none' }}
                            title="Click to toggle Available / Sold Out"
                          >
                            {dish.is_available ? 'Available' : 'Sold Out'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleVisible(dish)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: dish.is_visible ? 'var(--admin-success)' : 'var(--admin-text-dim)' }}
                            title="Click to toggle Visible / Hidden"
                          >
                            {dish.is_visible ? <Eye size={17} /> : <EyeOff size={17} />}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              onClick={() => handleMoveDishOrder(idx, 'up')}
                              disabled={idx === 0}
                              title="Move Up"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              onClick={() => handleMoveDishOrder(idx, 'down')}
                              disabled={idx === filteredDishes.length - 1}
                              title="Move Down"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              onClick={() => handleDuplicateDish(dish.id)}
                              title="Duplicate Dish"
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              onClick={() => handleOpenEditDish(dish)}
                              title="Edit Dish"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              style={{ color: 'var(--admin-danger)' }}
                              onClick={() => handleDeleteDish(dish.id, dish.name)}
                              title="Delete Dish"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SHARED CATEGORIES */}
      {activeMenuTab === 'categories' && (
        <div style={{ maxWidth: '800px' }}>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Shared Categories ({categories.length})</h3>
              <button
                type="button"
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => {
                  setCatForm({ name: '', description: '', visible: true });
                  setIsCatModalOpen(true);
                }}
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
                          <div style={{ fontWeight: 500 }}>{cat.name}</div>
                          {cat.description && <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>{cat.description}</div>}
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
                            onClick={() => handleMoveCategoryOrder(idx, 'up')}
                            disabled={idx === 0}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => handleMoveCategoryOrder(idx, 'down')}
                            disabled={idx === categories.length - 1}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => {
                              setCatForm({ id: cat.id, name: cat.name, description: cat.description || '', visible: Boolean(cat.visible) });
                              setIsCatModalOpen(true);
                            }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            style={{ color: 'var(--admin-danger)' }}
                            onClick={() => handleDeleteCategory(cat)}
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
      )}

      {/* TAB 3: MENU VIDEO & TITLES */}
      {activeMenuTab === 'video' && (
        <MenuVideoPanel
          selectedMenuForVideo={selectedMenuForVideo}
          onSelectMenu={setSelectedMenuForVideo}
          videoTitle={videoTitle}
          onChangeTitle={setVideoTitle}
          videoSubtitle={videoSubtitle}
          onChangeSubtitle={setVideoSubtitle}
          videoUrl={videoUrl}
          onChangeVideoUrl={setVideoUrl}
          onClearVideo={() => {
            setVideoUrl('');
            setVideoPublicId('');
          }}
          uploadingVideo={uploadingVideo}
          onUploadVideo={handleVideoUpload}
          onSave={handleSaveMenuVideo}
        />
      )}

      {/* TAB 4: MENU ACTION BUTTONS */}
      {activeMenuTab === 'buttons' && (
        <MenuButtonsPanel
          buttons={buttons}
          onOpenCreate={handleOpenCreateButton}
          onOpenEdit={handleOpenEditButton}
          onToggleEnable={handleToggleEnableButton}
          onReorder={handleReorderButton}
          onDelete={handleDeleteButton}
        />
      )}

      {/* DISH CREATE / EDIT DRAWER */}
      <MenuDishModal
        isOpen={isDishDrawerOpen}
        editingDish={editingDish}
        dishForm={dishForm}
        setDishForm={setDishForm}
        categories={categories}
        pricingSettings={pricingSettings}
        previewSpecialPrice={previewSpecialPrice}
        uploadingImage={uploadingImage}
        uploadProgress={uploadProgress}
        onImageFileChange={handleImageFileChange}
        onRemoveImage={handleRemoveImage}
        onClose={() => setIsDishDrawerOpen(false)}
        onSave={handleSaveDish}
      />

      {/* CATEGORY MODALS */}
      <MenuCategoryModals
        isCatModalOpen={isCatModalOpen}
        catForm={catForm}
        setCatForm={setCatForm}
        onCloseCatModal={() => setIsCatModalOpen(false)}
        onSaveCategory={handleSaveCategory}
        deleteCatChoice={deleteCatChoice}
        categories={categories}
        reassignTargetCat={reassignTargetCat}
        setReassignTargetCat={setReassignTargetCat}
        onConfirmCategoryChoice={handleConfirmCategoryChoice}
        onCancelDeleteChoice={() => setDeleteCatChoice(null)}
      />

      {/* MENU BUTTON CREATE / EDIT MODAL */}
      <MenuButtonModal
        isOpen={isButtonModalOpen}
        editingButton={editingButton}
        buttonForm={buttonForm}
        setButtonForm={setButtonForm}
        onTypeChange={handleButtonTypeChange}
        onClose={() => setIsButtonModalOpen(false)}
        onSave={handleSaveButton}
      />
    </div>
  );
};
