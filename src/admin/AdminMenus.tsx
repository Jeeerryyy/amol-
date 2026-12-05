import React, { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { adminApi, adminFetch, uploadToCloudinary } from './adminApi';
import { AdminMenusSkeleton } from './AdminSkeleton';
import { optimizeImageUrl } from '../utils/network';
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
  AlertCircle,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { MenuVideoPanel } from './menus/MenuVideoPanel';
import { MenuButtonsPanel } from './menus/MenuButtonsPanel';
import { MenuDishModal } from './menus/MenuDishModal';
import { MenuCategoryModals } from './menus/MenuCategoryModals';
import { MenuButtonModal } from './menus/MenuButtonModal';
import { MenuCsvImportModal } from './menus/MenuCsvImportModal';

export const AdminMenus: React.FC<{ requestedTab?: string }> = ({ requestedTab }) => {
  const cachedCategories = adminApi.getCached<any[]>('/categories');
  const cachedDishes = adminApi.getCached<any[]>('/dishes');
  const cachedTrash = adminApi.getCached<any[]>('/dishes/trash');
  const cachedSettings = adminApi.getCached<{ special_markup_percent: number; rounding_step: number }>('/settings');
  const cachedMenus = adminApi.getCached<any[]>('/menus');
  const cachedButtons = adminApi.getCached<any[]>('/menu-buttons');
  const hasWarmCache = Boolean(Array.isArray(cachedDishes) && Array.isArray(cachedCategories));

  const [activeMenuTab, setActiveMenuTab] = useState<'dishes' | 'categories' | 'video' | 'buttons' | 'trash'>('dishes');
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 860px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobileView(e.matches);
    setIsMobileView(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (
      requestedTab === 'dishes' ||
      requestedTab === 'categories' ||
      requestedTab === 'video' ||
      requestedTab === 'buttons' ||
      requestedTab === 'trash'
    ) {
      setActiveMenuTab(requestedTab);
    }
  }, [requestedTab]);
  const [menuScopeFilter, setMenuScopeFilter] = useState<'all' | 'main' | 'special'>('all');

  // Categories & Dishes state
  const [categories, setCategories] = useState<any[]>(Array.isArray(cachedCategories) ? cachedCategories : []);
  const [dishes, setDishes] = useState<any[]>(Array.isArray(cachedDishes) ? cachedDishes : []);
  const [trashedDishes, setTrashedDishes] = useState<any[]>(Array.isArray(cachedTrash) ? cachedTrash : []);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);
  const [uploadingDishVideo, setUploadingDishVideo] = useState<boolean>(false);
  const [pricingSettings, setPricingSettings] = useState<{ markup: number; rounding: number }>({
    markup: cachedSettings?.special_markup_percent ?? 10,
    rounding: cachedSettings?.rounding_step ?? 1,
  });
  const [loading, setLoading] = useState<boolean>(!hasWarmCache);
  const [refreshing, setRefreshing] = useState<boolean>(hasWarmCache);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSavingDish, setIsSavingDish] = useState<boolean>(false);
  const [isSavingCategory, setIsSavingCategory] = useState<boolean>(false);
  const [isSavingButton, setIsSavingButton] = useState<boolean>(false);
  const [isSavingVideo, setIsSavingVideo] = useState<boolean>(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Menu Buttons state
  const [buttons, setButtons] = useState<any[]>(Array.isArray(cachedButtons) ? cachedButtons : []);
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
    label: '',
    url: '',
    phone: '',
    bg_color: '#1E7B46',
    hover_color: '#EA580C',
    is_enabled: 1,
    sort_order: 1,
  });

  // Filters & Search + Responsive Pagination
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [availFilter, setAvailFilter] = useState<string>('');
  const [visFilter, setVisFilter] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(50);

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
  const [menuData, setMenuData] = useState<any[]>(Array.isArray(cachedMenus) ? cachedMenus : []);
  const [selectedMenuForVideo, setSelectedMenuForVideo] = useState<'main' | 'special'>('main');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  };

  const loadAll = async () => {
    if (dishes.length === 0 && categories.length === 0) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    try {
      const [cats, dishList, trashList, pSettings, menus, btnList] = await Promise.all([
        adminFetch('/api/admin/categories'),
        adminFetch('/api/admin/dishes'),
        adminFetch('/api/admin/dishes/trash').catch(() => []),
        adminFetch('/api/admin/settings'),
        adminFetch('/api/admin/menus'),
        adminFetch('/api/admin/menu-buttons'),
      ]);
      setCategories(cats);
      setDishes(dishList);
      setTrashedDishes(Array.isArray(trashList) ? trashList : []);
      setPricingSettings({
        markup: pSettings?.special_markup_percent ?? 10,
        rounding: pSettings?.rounding_step ?? 1,
      });
      setMenuData(menus);
      setButtons(btnList || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshDishesOnly = async () => {
    const dishList = await adminFetch('/api/admin/dishes');
    if (Array.isArray(dishList)) setDishes(dishList);
  };

  const refreshTrashOnly = async () => {
    const trashList = await adminFetch('/api/admin/dishes/trash').catch(() => null);
    if (Array.isArray(trashList)) setTrashedDishes(trashList);
  };

  const refreshCategoriesOnly = async () => {
    const cats = await adminFetch('/api/admin/categories');
    if (Array.isArray(cats)) setCategories(cats);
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
    const colorPresets: Record<string, { bg_color: string; hover_color: string }> = {
      whatsapp: { bg_color: '#1E7B46', hover_color: '#EA580C' },
      call_waiter: { bg_color: '#FAF4EC', hover_color: '#EADECF' },
      zomato: { bg_color: '#E23744', hover_color: '#B81D29' },
      swiggy: { bg_color: '#FC8019', hover_color: '#D8660C' },
      custom: { bg_color: '#1F2937', hover_color: '#EA580C' },
    };

    const colors = colorPresets[newType] || colorPresets.custom;
    setButtonForm((prev) => ({
      ...prev,
      type: newType,
      bg_color: colors.bg_color,
      hover_color: colors.hover_color,
    }));
  };

  const handleOpenCreateButton = () => {
    setEditingButton(null);
    setButtonForm({
      type: 'custom',
      label: '',
      url: '',
      phone: '',
      bg_color: '#1F2937',
      hover_color: '#EA580C',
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
    if (isSavingButton) return;
    if (!buttonForm.label.trim()) {
      showToast('Button label is required', 'error');
      return;
    }
    setIsSavingButton(true);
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
      showToast(err.message || 'Failed to save action button', 'error');
    } finally {
      setIsSavingButton(false);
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
      showToast(err.message || 'Failed to delete action button', 'error');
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
      showToast(err.message || 'Failed to toggle button status', 'error');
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
      showToast(err.message || 'Failed to reorder buttons', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setVisibleLimit(50);
  }, [deferredSearchQuery, categoryFilter, menuScopeFilter, availFilter, visFilter]);

  // Filtered dishes (memoized + deferred search for smooth 60fps typing across 280+ rows)
  const filteredDishes = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return dishes.filter((d) => {
      if (q) {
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
  }, [dishes, deferredSearchQuery, categoryFilter, menuScopeFilter, availFilter, visFilter]);

  const visibleDishes = useMemo(
    () => filteredDishes.slice(0, visibleLimit),
    [filteredDishes, visibleLimit]
  );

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
      order_url: '',
      video_url: '',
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
    if (isSavingDish) return;
    if (!dishForm.name.trim()) return showToast('Dish name is required', 'error');
    if (!dishForm.category_id) return showToast('Category is required', 'error');

    if (dishForm.price_type === 'single') {
      if (isNaN(Number(dishForm.base_price)) || Number(dishForm.base_price) <= 0) {
        return showToast('Dish price must be a positive number greater than 0', 'error');
      }
    } else if (dishForm.price_type === 'variants') {
      if (!dishForm.variants || dishForm.variants.length === 0) {
        return showToast('At least one variant is required', 'error');
      }
      for (const v of dishForm.variants) {
        if (!v.label || !String(v.label).trim()) {
          return showToast('Please enter a label for every variant', 'error');
        }
        if (isNaN(Number(v.base_price)) || Number(v.base_price) <= 0) {
          return showToast(`Price for variant "${v.label}" must be greater than 0`, 'error');
        }
      }
    }

    setIsSavingDish(true);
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
      await refreshDishesOnly();
    } catch (err: any) {
      showToast(err.message || 'Failed to save dish', 'error');
    } finally {
      setIsSavingDish(false);
    }
  };

  // Duplicate Dish
  const handleDuplicateDish = async (dishId: string) => {
    if (busyActionId) return;
    setBusyActionId(dishId);
    try {
      await adminFetch(`/api/admin/dishes/${dishId}/duplicate`, { method: 'POST' });
      showToast('Dish duplicated successfully');
      await refreshDishesOnly();
    } catch (err: any) {
      showToast(err.message || 'Duplicate failed', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Delete Dish (optimistic UI update, avoids re-fetching all 6 endpoints)
  const handleDeleteDish = async (dishId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    if (busyActionId) return;
    setBusyActionId(dishId);
    const prevDishes = dishes;
    const removed = dishes.find((d) => d.id === dishId);
    setDishes((curr) => curr.filter((d) => d.id !== dishId));
    setSelectedDishIds((curr) => curr.filter((id) => id !== dishId));
    try {
      await adminFetch(`/api/admin/dishes/${dishId}`, { method: 'DELETE' });
      showToast(`Deleted "${name}"`);
      if (removed) {
        setTrashedDishes((curr) => [{ ...removed, deleted_at: new Date().toISOString() }, ...curr]);
      } else {
        refreshTrashOnly();
      }
    } catch (err: any) {
      setDishes(prevDishes);
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Toggle Availability (optimistic UI update)
  const handleToggleAvailable = async (dish: any) => {
    if (busyActionId) return;
    setBusyActionId(dish.id);
    const updated = dish.is_available === 1 ? 0 : 1;
    setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, is_available: updated } : d)));
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...dish, is_available: updated }),
      });
      showToast(`Marked "${dish.name}" ${updated ? 'Available' : 'Sold Out'}`);
    } catch (err: any) {
      setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, is_available: dish.is_available } : d)));
      showToast(err.message || 'Failed to update availability', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Toggle Visibility (optimistic UI update)
  const handleToggleVisible = async (dish: any) => {
    if (busyActionId) return;
    setBusyActionId(dish.id);
    const updated = dish.is_visible === 1 ? 0 : 1;
    setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, is_visible: updated } : d)));
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...dish, is_visible: updated }),
      });
      showToast(`Marked "${dish.name}" ${updated ? 'Visible' : 'Hidden'}`);
    } catch (err: any) {
      setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, is_visible: dish.is_visible } : d)));
      showToast(err.message || 'Failed to update visibility', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Dish Image Upload via Cloudinary
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (dishForm.images.length >= 5) {
      return showToast('Maximum 5 images allowed per dish.', 'error');
    }

    setUploadingImage(true);
    setUploadProgress(10);

    try {
      const file = files[0];
      const uploaded = await uploadToCloudinary({
        file,
        folder: 'amol-veg-resto/dishes',
        resourceType: 'image',
        onProgress: (pct: number) => setUploadProgress(pct),
      });

      const newImages = [...dishForm.images, { url: uploaded.url, public_id: uploaded.public_id }];
      setDishForm({ ...dishForm, images: newImages });
      showToast('Image uploaded successfully.');
    } catch (err: any) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
      setUploadProgress(0);
    }
  };

  // Add persistent Image URL directly into the current dish form
  const handleAddImageUrl = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    if (dishForm.images.length >= 5) {
      showToast('Maximum 5 images allowed per dish.', 'error');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
      showToast('Image URL must start with https:// or /', 'error');
      return;
    }
    setDishForm({ ...dishForm, images: [...dishForm.images, { url: trimmed, public_id: null }] });
    showToast('Dish image URL added');
  };

  // Remove Dish Image
  const handleRemoveImage = (idx: number) => {
    const updated = dishForm.images.filter((_: any, i: number) => i !== idx);
    setDishForm({ ...dishForm, images: updated });
  };

  // Dish Video Upload (Cloudinary)
  const handleDishVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDishVideo(true);
    try {
      const result = await uploadToCloudinary({
        file,
        folder: 'amol-veg-resto/dishes',
        resourceType: 'video',
      });
      setDishForm((prev: any) => ({ ...prev, video_url: result.url }));
      showToast('Dish video uploaded');
    } catch (err: any) {
      showToast(err.message || 'Dish video upload failed', 'error');
    } finally {
      setUploadingDishVideo(false);
    }
  };

  // Restore Dish from Trash
  const handleRestoreDish = async (dish: any) => {
    if (busyActionId) return;
    setBusyActionId(dish.id);
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}/restore`, { method: 'POST' });
      showToast(`Restored "${dish.name}"`);
      setTrashedDishes((curr) => curr.filter((d) => d.id !== dish.id));
      refreshDishesOnly();
    } catch (err: any) {
      showToast(err.message || 'Failed to restore dish', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Permanently Purge Trashed Dish
  const handlePermanentDeleteDish = async (dish: any) => {
    if (busyActionId) return;
    if (!window.confirm(`Permanently delete "${dish.name}"? This cannot be undone.`)) return;
    setBusyActionId(dish.id);
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}/permanent`, { method: 'DELETE' });
      showToast(`Permanently deleted "${dish.name}"`);
      setTrashedDishes((curr) => curr.filter((d) => d.id !== dish.id));
    } catch (err: any) {
      showToast(err.message || 'Failed to permanently delete dish', 'error');
    } finally {
      setBusyActionId(null);
    }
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
      showToast(err.message || 'Bulk action failed', 'error');
    }
  };

  // Reorder dishes up/down sequentially (prevents silent failures when adjacent rows share sort_order)
  const handleMoveDishOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= filteredDishes.length) return;

    const current = filteredDishes[index];
    const target = filteredDishes[targetIndex];

    const masterIdxA = dishes.findIndex((d) => d.id === current.id);
    const masterIdxB = dishes.findIndex((d) => d.id === target.id);
    if (masterIdxA === -1 || masterIdxB === -1) return;

    const prevDishes = [...dishes];
    const nextDishes = [...dishes];
    const [moved] = nextDishes.splice(masterIdxA, 1);
    const insertIdx = masterIdxA < masterIdxB ? masterIdxB : masterIdxB;
    nextDishes.splice(insertIdx, 0, moved);

    const normalized = nextDishes.map((d, i) => ({ ...d, sort_order: i + 1 }));
    setDishes(normalized);

    try {
      await adminFetch('/api/admin/dishes/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({
          items: normalized.map((d) => ({ id: d.id, sort_order: d.sort_order })),
        }),
      });
    } catch (err: any) {
      setDishes(prevDishes);
      showToast(err.message || 'Failed to reorder dishes', 'error');
    }
  };

  // Categories CRUD
  const handleSaveCategory = async () => {
    if (isSavingCategory) return;
    if (!catForm.name.trim()) return showToast('Category name is required', 'error');
    setIsSavingCategory(true);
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
      await refreshCategoriesOnly();
    } catch (err: any) {
      showToast(err.message || 'Failed to save category', 'error');
    } finally {
      setIsSavingCategory(false);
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
      if (count === 0) {
        showToast(err.message || 'Failed to delete category', 'error');
        return;
      }
      setDeleteCatChoice({ catId: cat.id, dishCount: count });
      setReassignTargetCat(categories.find((c) => c.id !== cat.id)?.id || '');
    }
  };

  const handleConfirmCategoryChoice = async (deleteDishesToo: boolean) => {
    if (!deleteCatChoice || isSavingCategory) return;
    setIsSavingCategory(true);
    try {
      const url = deleteDishesToo
        ? `/api/admin/categories/${deleteCatChoice.catId}?deleteDishes=true`
        : `/api/admin/categories/${deleteCatChoice.catId}?reassignToCategoryId=${reassignTargetCat}`;

      await adminFetch(url, { method: 'DELETE' });
      showToast('Category and dishes processed.');
      setDeleteCatChoice(null);
      loadAll();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete category', 'error');
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Reorder Categories sequentially
  const handleMoveCategoryOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const prevCats = [...categories];
    const nextCats = [...categories];
    const [moved] = nextCats.splice(index, 1);
    nextCats.splice(targetIndex, 0, moved);

    const normalized = nextCats.map((c, i) => ({ ...c, sort_order: i + 1 }));
    setCategories(normalized);

    try {
      await adminFetch('/api/admin/categories/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({
          items: normalized.map((c) => ({ id: c.id, sort_order: c.sort_order })),
        }),
      });
    } catch (err: any) {
      setCategories(prevCats);
      showToast(err.message || 'Failed to reorder categories', 'error');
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
    if (isSavingVideo) return;
    setIsSavingVideo(true);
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
      showToast(err.message || 'Failed to update menu video', 'error');
    } finally {
      setIsSavingVideo(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingVideo(true);

    try {
      const res = await uploadToCloudinary({
        file: files[0],
        folder: 'amol-veg-resto/menu',
        resourceType: 'video',
      });
      setVideoUrl(res.url);
      setVideoPublicId(res.public_id);
      showToast('Video uploaded. Remember to click Save.');
    } catch (err: any) {
      showToast(err.message || 'Video upload failed', 'error');
    } finally {
      setUploadingVideo(false);
    }
  };

  const calcAutoSpecial = (baseVal: number) =>
    Math.round((baseVal * (1 + pricingSettings.markup / 100)) / pricingSettings.rounding) * pricingSettings.rounding;

  const formatVariantRange = (variants: any[], useSpecial: boolean) => {
    const vals = (variants || [])
      .map((v) => {
        if (!useSpecial) return Number(v.base_price) || 0;
        if (dishForm.scope === 'special_only') return Number(v.base_price) || 0;
        if (v.special_price_override !== null && v.special_price_override !== '' && v.special_price_override !== undefined) {
          return Number(v.special_price_override);
        }
        return v.special_price ? Number(v.special_price) : calcAutoSpecial(Number(v.base_price) || 0);
      })
      .filter((n) => Number.isFinite(n) && n > 0);
    if (vals.length === 0) return '—';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return min === max ? `₹ ${min}` : `₹ ${min}–${max}`;
  };

  // Special Price Preview Helper
  const previewSpecialPrice =
    dishForm.price_type === 'variants'
      ? Number(
          formatVariantRange(dishForm.variants || [], true)
            .replace(/[^0-9]/g, ' ')
            .trim()
            .split(/\s+/)[0] || 0
        )
      : dishForm.scope === 'special_only'
      ? Number(dishForm.base_price) || 0
      : dishForm.special_price_override !== null && dishForm.special_price_override !== ''
      ? Number(dishForm.special_price_override)
      : calcAutoSpecial(Number(dishForm.base_price) || 0);

  if (loading && dishes.length === 0 && categories.length === 0) {
    return <AdminMenusSkeleton />;
  }

  return (
    <div>
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="admin-page-title">Menus Management</h1>
            {refreshing && (
              <span className="admin-sync-badge">
                <span className="admin-sync-dot" aria-hidden="true" />
                Updating...
              </span>
            )}
          </div>
          <p className="admin-page-subtitle">
            Manage Dishes, Shared Categories & Hero Video for Main & Special Menus
          </p>
        </div>

        <div className="admin-page-header-actions">
          {activeMenuTab === 'dishes' && (
            <>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setIsCsvModalOpen(true)}
              >
                <Upload size={16} />
                <span>Import CSV</span>
              </button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={handleOpenCreateDish}>
                <Plus size={16} />
                <span>Create Dish</span>
              </button>
            </>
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

      {toast && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: toast.type === 'error' ? 'var(--admin-danger-soft)' : 'var(--admin-success-soft)',
            color: toast.type === 'error' ? 'var(--admin-danger)' : 'var(--admin-success)',
            borderRadius: 'var(--admin-radius-md)',
            marginBottom: '18px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {toast.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}
          <span>{toast.message}</span>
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
        <button
          type="button"
          className={`admin-tab-btn ${activeMenuTab === 'trash' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('trash')}
        >
          <Trash2 size={16} />
          <span>Trash ({trashedDishes.length})</span>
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
                aria-label="Search dishes"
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
              aria-label="Filter by menu scope"
              value={menuScopeFilter}
              onChange={(e: any) => setMenuScopeFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '1 1 150px', minWidth: '148px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="all">All Menus</option>
              <option value="main">Main Menu Only</option>
              <option value="special">Special Menu Only</option>
            </select>

            {/* Category Filter */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '1 1 170px', minWidth: '160px', minHeight: '38px', fontSize: '13px' }}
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
              aria-label="Filter by availability"
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '1 1 155px', minWidth: '150px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="">All Availability</option>
              <option value="1">Available</option>
              <option value="0">Sold Out</option>
            </select>

            {/* Visibility Filter */}
            <select
              aria-label="Filter by visibility"
              value={visFilter}
              onChange={(e) => setVisFilter(e.target.value)}
              className="admin-select"
              style={{ flex: '1 1 145px', minWidth: '142px', minHeight: '38px', fontSize: '13px' }}
            >
              <option value="">All Visibility</option>
              <option value="1">Visible</option>
              <option value="0">Hidden</option>
            </select>
          </div>

          {/* Bulk Actions Bar if items selected */}
          {selectedDishIds.length > 0 && (
            <div className="admin-bulk-bar">
              <span style={{ fontSize: '13.5px', fontWeight: 600 }}>
                {selectedDishIds.length} dish(es) selected
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-dark-surface admin-btn-sm"
                  onClick={() => handleBulkAction('set_available', true)}
                >
                  Mark Available
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-dark-surface admin-btn-sm"
                  onClick={() => handleBulkAction('set_available', false)}
                >
                  Mark Sold Out
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-dark-surface admin-btn-sm"
                  onClick={() => handleBulkAction('set_visible', true)}
                >
                  Show
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-dark-surface admin-btn-sm"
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

          {/* Dishes View: Responsive Mobile Cards (<= 860px) OR Compact Sticky-Action Desktop Table (> 860px) */}
          {isMobileView ? (
            <div className="admin-mobile-dish-list">
              {filteredDishes.length === 0 ? (
                <div className="admin-empty-state">No dishes match current filters.</div>
              ) : (
                <>
                  {visibleDishes.map((dish, idx) => {
                    const catName = categories.find((c) => c.id === dish.category_id)?.name || dish.category_id;
                    const rawImgUrl = dish.images?.[0]?.url;
                    const imgUrl = rawImgUrl ? optimizeImageUrl(rawImgUrl, 120) : '/images/dish-placeholder.svg';
                    const isSelected = selectedDishIds.includes(dish.id);
                    const mainPriceLabel =
                      dish.scope === 'special_only'
                        ? '—'
                        : dish.price_type === 'variants' && dish.variants?.length
                          ? formatVariantRange(dish.variants, false)
                          : `₹ ${dish.base_price}`;
                    const specialPriceLabel =
                      dish.price_type === 'variants' && dish.variants?.length
                        ? formatVariantRange(dish.variants, true)
                        : `₹ ${dish.special_price}`;

                    return (
                      <div key={dish.id} className="admin-mobile-dish-card" style={{ opacity: dish.is_visible ? 1 : 0.65 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <input
                            type="checkbox"
                            aria-label={`Select ${dish.name}`}
                            checked={isSelected}
                            style={{ marginTop: '4px', width: '16px', height: '16px' }}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedDishIds([...selectedDishIds, dish.id]);
                              else setSelectedDishIds(selectedDishIds.filter((id) => id !== dish.id));
                            }}
                          />
                          <img
                            src={imgUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            style={{ width: '50px', height: '50px', borderRadius: '8px', objectFit: 'cover', backgroundColor: '#F8EFE4', flexShrink: 0 }}
                            onError={(e) => {
                              e.currentTarget.src = '/images/dish-placeholder.svg';
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--admin-text-heading)', lineHeight: 1.3 }}>
                              {dish.name}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--admin-text-secondary)', marginTop: '2px' }}>
                              {catName}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                              <span className={`admin-badge ${dish.scope === 'special_only' ? 'admin-badge-neutral' : 'admin-badge-info'}`} style={{ fontSize: '10.5px' }}>
                                {dish.scope === 'both' ? 'Main + Special' : 'Special Only'}
                              </span>
                              {dish.tags?.includes('jain') && (
                                <span className="admin-badge admin-badge-success" style={{ fontSize: '10.5px' }}>Jain</span>
                              )}
                              {dish.badges?.map((b: string) => (
                                <span key={b} className="admin-badge admin-badge-warning" style={{ fontSize: '10.5px' }}>
                                  {b}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--admin-border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px' }}>
                            <span>Main: <strong>{mainPriceLabel}</strong></span>
                            <span style={{ color: 'var(--admin-accent)' }}>Special: <strong>{specialPriceLabel}</strong></span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleAvailable(dish)}
                              className={`admin-badge ${dish.is_available ? 'admin-badge-success' : 'admin-badge-danger'}`}
                              style={{ cursor: 'pointer', border: 'none', padding: '5px 9px' }}
                            >
                              {dish.is_available ? 'Available' : 'Sold Out'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleVisible(dish)}
                              className="admin-action-icon-btn"
                              aria-label={dish.is_visible ? 'Hide dish' : 'Show dish'}
                              style={{ color: dish.is_visible ? 'var(--admin-success)' : 'var(--admin-text-dim)' }}
                            >
                              {dish.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <button
                              type="button"
                              className="admin-action-icon-btn"
                              onClick={() => handleMoveDishOrder(idx, 'up')}
                              disabled={idx === 0}
                              title="Move Up"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-icon-btn"
                              onClick={() => handleMoveDishOrder(idx, 'down')}
                              disabled={idx === filteredDishes.length - 1}
                              title="Move Down"
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-action-icon-btn"
                              onClick={() => handleDuplicateDish(dish.id)}
                              title="Duplicate Dish"
                            >
                              <Copy size={15} />
                            </button>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              onClick={() => handleOpenEditDish(dish)}
                            >
                              <Edit size={13} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="admin-action-icon-btn"
                              style={{ color: 'var(--admin-danger)' }}
                              onClick={() => handleDeleteDish(dish.id, dish.name)}
                              title="Delete Dish"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="admin-card" style={{ padding: '0', marginBottom: 0 }}>
                    <div className="admin-pagination-bar">
                      <span style={{ fontSize: '13px', color: 'var(--admin-text-secondary)' }}>
                        Showing <strong>{visibleDishes.length}</strong> of <strong>{filteredDishes.length}</strong> dishes
                      </span>
                      {visibleLimit < filteredDishes.length && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            onClick={() => setVisibleLimit((prev) => prev + 50)}
                          >
                            Load Next 50
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => setVisibleLimit(filteredDishes.length)}
                          >
                            Show All ({filteredDishes.length})
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-menus-table">
                <thead>
                  <tr>
                    <th style={{ width: '36px' }}>
                      <input
                        type="checkbox"
                        checked={selectedDishIds.length === filteredDishes.length && filteredDishes.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedDishIds(filteredDishes.map((d) => d.id));
                          else setSelectedDishIds([]);
                        }}
                      />
                    </th>
                    <th style={{ width: '52px' }}>Photo</th>
                    <th>Name & Badges</th>
                    <th>Category</th>
                    <th>Main</th>
                    <th>Special</th>
                    <th>Scope</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center' }}>Vis</th>
                    <th className="admin-menus-actions-cell">Actions</th>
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
                    visibleDishes.map((dish, idx) => {
                      const catName = categories.find((c) => c.id === dish.category_id)?.name || dish.category_id;
                      const rawImgUrl = dish.images?.[0]?.url;
                      const imgUrl = rawImgUrl ? optimizeImageUrl(rawImgUrl, 120) : '/images/dish-placeholder.svg';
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
                              loading="lazy"
                              decoding="async"
                              style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', backgroundColor: '#F8EFE4' }}
                              onError={(e) => {
                                e.currentTarget.src = '/images/dish-placeholder.svg';
                              }}
                            />
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--admin-text-main)', lineHeight: 1.3 }}>
                              {dish.name}
                            </div>
                            <div style={{ display: 'flex', gap: '4px', marginTop: '3px', flexWrap: 'wrap' }}>
                              {dish.badges?.map((b: string) => (
                                <span key={b} className="admin-badge admin-badge-success" style={{ fontSize: '10px' }}>
                                  {b}
                                </span>
                              ))}
                              {dish.tags?.includes('jain') && (
                                <span className="admin-badge admin-badge-neutral" style={{ fontSize: '10px', color: '#2E7D32' }}>
                                  Jain
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ color: 'var(--admin-text-muted)', fontSize: '12.5px' }}>{catName}</td>
                          <td style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                            {dish.scope === 'special_only' ? (
                              <span style={{ color: 'var(--admin-text-dim)' }}>—</span>
                            ) : dish.price_type === 'variants' && dish.variants?.length ? (
                              formatVariantRange(dish.variants, false)
                            ) : (
                              `₹ ${dish.base_price}`
                            )}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--admin-accent)', whiteSpace: 'nowrap' }}>
                            {dish.price_type === 'variants' && dish.variants?.length
                              ? formatVariantRange(dish.variants, true)
                              : `₹ ${dish.special_price}`}
                            {dish.special_price_override !== null && dish.price_type !== 'variants' && (
                              <span style={{ fontSize: '10.5px', color: 'var(--admin-text-dim)', marginLeft: '4px' }}>
                                (Manual)
                              </span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`admin-badge ${dish.scope === 'special_only' ? 'admin-badge-neutral' : 'admin-badge-success'}`}
                              style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                            >
                              {dish.scope === 'both' ? 'Both' : 'Special'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleAvailable(dish)}
                              className={`admin-badge ${dish.is_available ? 'admin-badge-success' : 'admin-badge-danger'}`}
                              style={{ cursor: 'pointer', border: 'none', whiteSpace: 'nowrap' }}
                              title="Click to toggle Available / Sold Out"
                            >
                              {dish.is_available ? 'Available' : 'Sold Out'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleVisible(dish)}
                              className="admin-action-icon-btn"
                              style={{ color: dish.is_visible ? 'var(--admin-success)' : 'var(--admin-text-dim)' }}
                              title="Click to toggle Visible / Hidden"
                            >
                              {dish.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                            </button>
                          </td>
                          <td className="admin-menus-actions-cell">
                            <div style={{ display: 'inline-flex', gap: '2px', alignItems: 'center' }}>
                              <button
                                type="button"
                                className="admin-action-icon-btn"
                                onClick={() => handleMoveDishOrder(idx, 'up')}
                                disabled={idx === 0}
                                title="Move Up"
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-action-icon-btn"
                                onClick={() => handleMoveDishOrder(idx, 'down')}
                                disabled={idx === filteredDishes.length - 1}
                                title="Move Down"
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-action-icon-btn"
                                onClick={() => handleDuplicateDish(dish.id)}
                                title="Duplicate Dish"
                              >
                                <Copy size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-action-icon-btn"
                                onClick={() => handleOpenEditDish(dish)}
                                title="Edit Dish"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-action-icon-btn"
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
              {filteredDishes.length > 0 && (
                <div className="admin-pagination-bar">
                  <span style={{ fontSize: '13px', color: 'var(--admin-text-secondary)' }}>
                    Showing <strong>{visibleDishes.length}</strong> of <strong>{filteredDishes.length}</strong> dishes
                  </span>
                  {visibleLimit < filteredDishes.length && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => setVisibleLimit((prev) => prev + 50)}
                      >
                        Load Next 50
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => setVisibleLimit(filteredDishes.length)}
                      >
                        Show All ({filteredDishes.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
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
          isSaving={isSavingVideo}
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

      {/* TAB 5: SOFT-DELETED DISHES TRASH */}
      {activeMenuTab === 'trash' && (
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
                          onClick={() => handleRestoreDish(td)}
                          style={{ marginRight: '8px' }}
                        >
                          <RotateCcw size={13} />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          disabled={busyActionId === td.id}
                          onClick={() => handlePermanentDeleteDish(td)}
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
      )}

      {/* CSV IMPORT PREVIEW MODAL */}
      <MenuCsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        existingDishes={dishes}
        categories={categories}
        onImported={(msg) => {
          showToast(msg);
          loadAll();
        }}
        onError={(msg) => showToast(msg, 'error')}
      />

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
        uploadingVideo={uploadingDishVideo}
        isSaving={isSavingDish}
        onImageFileChange={handleImageFileChange}
        onDishVideoFileChange={handleDishVideoFileChange}
        onAddImageUrl={handleAddImageUrl}
        onRemoveImage={handleRemoveImage}
        onClose={() => !isSavingDish && setIsDishDrawerOpen(false)}
        onSave={handleSaveDish}
      />

      {/* CATEGORY MODALS */}
      <MenuCategoryModals
        isCatModalOpen={isCatModalOpen}
        catForm={catForm}
        setCatForm={setCatForm}
        isSaving={isSavingCategory}
        onCloseCatModal={() => !isSavingCategory && setIsCatModalOpen(false)}
        onSaveCategory={handleSaveCategory}
        deleteCatChoice={deleteCatChoice}
        categories={categories}
        reassignTargetCat={reassignTargetCat}
        setReassignTargetCat={setReassignTargetCat}
        onConfirmCategoryChoice={handleConfirmCategoryChoice}
        onCancelDeleteChoice={() => !isSavingCategory && setDeleteCatChoice(null)}
      />

      {/* MENU BUTTON CREATE / EDIT MODAL */}
      <MenuButtonModal
        isOpen={isButtonModalOpen}
        editingButton={editingButton}
        buttonForm={buttonForm}
        setButtonForm={setButtonForm}
        isSaving={isSavingButton}
        onTypeChange={handleButtonTypeChange}
        onClose={() => !isSavingButton && setIsButtonModalOpen(false)}
        onSave={handleSaveButton}
      />
    </div>
  );
};
