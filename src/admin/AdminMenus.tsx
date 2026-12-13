import React, { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { adminApi, adminFetch, uploadToCloudinary } from './adminApi';
import { AdminMenusSkeleton } from './AdminSkeleton';
import {
  UtensilsCrossed,
  Plus,
  Trash2,
  Video,
  Check,
  Layers,
  LayoutGrid,
  Sliders,
  AlertCircle,
  Upload,
} from 'lucide-react';
import {
  AssignableMenuTabId,
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  MenuTabCatalogItem,
  MenuTabId,
  normalizeCategoryGroupId,
  normalizeMenuTabsList,
  normalizeMenuTabsOrder,
} from '../../menuTabs.config.js';
import { MenuDishesPanel } from './menus/MenuDishesPanel';
import { MenuCategoriesPanel } from './menus/MenuCategoriesPanel';
import { MenuTabsPanel } from './menus/MenuTabsPanel';
import { DeleteTabState, MenuTabModal, MenuTabSavePayload } from './menus/MenuTabModal';
import { MenuTrashPanel } from './menus/MenuTrashPanel';
import { MenuVideoPanel } from './menus/MenuVideoPanel';
import { MenuButtonsPanel } from './menus/MenuButtonsPanel';
import { MenuDishModal } from './menus/MenuDishModal';
import { MasterIngredientItem, MasterTagItem } from './menus/MenuIngredientsPicker';
import { MenuCategoryModals } from './menus/MenuCategoryModals';
import { MenuButtonModal } from './menus/MenuButtonModal';
import { MenuCsvImportModal } from './menus/MenuCsvImportModal';

export const AdminMenus: React.FC<{ requestedTab?: string }> = ({ requestedTab }) => {
  const cachedCategories = adminApi.getCached<any[]>('/categories');
  const cachedDishes = adminApi.getCached<any[]>('/dishes');
  const cachedTrash = adminApi.getCached<any[]>('/dishes/trash');
  const cachedSettings = adminApi.getCached<{
    special_markup_percent: number;
    rounding_step: number;
    dish_images_mode?: 'off' | 'selected' | 'all';
    menu_tabs?: MenuTabCatalogItem[];
    menu_tabs_order?: MenuTabId[];
  }>('/settings');
  const cachedTabs = adminApi.getCached<{
    tabs?: MenuTabCatalogItem[];
    menu_tabs_order?: MenuTabId[];
  }>('/menu-tabs');
  const cachedMenus = adminApi.getCached<any[]>('/menus');
  const cachedButtons = adminApi.getCached<any[]>('/menu-buttons');
  const hasWarmCache = Boolean(Array.isArray(cachedDishes) && Array.isArray(cachedCategories));

  const [activeMenuTab, setActiveMenuTab] = useState<'dishes' | 'categories' | 'tabs' | 'video' | 'buttons' | 'trash'>('dishes');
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
      requestedTab === 'tabs' ||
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
  const [masterIngredients, setMasterIngredients] = useState<MasterIngredientItem[]>([]);
  const [masterTags, setMasterTags] = useState<MasterTagItem[]>([]);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);
  const [uploadingDishVideo, setUploadingDishVideo] = useState<boolean>(false);
  const [pricingSettings, setPricingSettings] = useState<{ markup: number; rounding: number }>({
    markup: cachedSettings?.special_markup_percent ?? 10,
    rounding: cachedSettings?.rounding_step ?? 1,
  });
  const [dishImagesMode, setDishImagesMode] = useState<'off' | 'selected' | 'all'>(
    cachedSettings?.dish_images_mode || 'off'
  );
  const [savingImagesMode, setSavingImagesMode] = useState<boolean>(false);
  const [menuTabs, setMenuTabs] = useState<MenuTabCatalogItem[]>(() =>
    normalizeMenuTabsList(
      cachedSettings?.menu_tabs || cachedTabs?.tabs || DEFAULT_MENU_TABS,
      cachedSettings?.menu_tabs_order || cachedTabs?.menu_tabs_order || DEFAULT_MENU_TABS_ORDER
    )
  );
  const [savingMenuTabs, setSavingMenuTabs] = useState<boolean>(false);
  const [menuTabsStatusMsg, setMenuTabsStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isTabModalOpen, setIsTabModalOpen] = useState<boolean>(false);
  const [editingTab, setEditingTab] = useState<MenuTabCatalogItem | null>(null);
  const [deleteTabState, setDeleteTabState] = useState<DeleteTabState | null>(null);
  const [reassignTabTargetId, setReassignTabTargetId] = useState<string>('');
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
    bg_color: '#3A2118',
    hover_color: '#F58220',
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
    ingredient_note: '',
    ingredients: [],
    gravy_type: 'none',
    main_ingredient: '',
    price_type: 'single',
    base_price: '' as any,
    special_price_override: null,
    variants: [],
    images: [],
    tags: [],
    spice_level: 'none',
    badges: [],
    is_available: 1,
    is_visible: 1,
    show_image: 0,
    scope: 'both',
  });
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Category Editor Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState<boolean>(false);
  const [uploadingCatImage, setUploadingCatImage] = useState<boolean>(false);
  const [catForm, setCatForm] = useState<{
    id?: string;
    name: string;
    description: string;
    group_id: AssignableMenuTabId;
    visible: boolean;
    image_url?: string;
    image_public_id?: string | null;
  }>({
    name: '',
    description: '',
    group_id: 'main_course',
    visible: true,
    image_url: '',
    image_public_id: null,
  });

  // Category Delete with Choice Modal
  const [deleteCatChoice, setDeleteCatChoice] = useState<{ catId: string; dishCount: number } | null>(null);
  const [reassignTargetCat, setReassignTargetCat] = useState<string>('');

  // Video Management State
  const [menuData, setMenuData] = useState<any[]>(Array.isArray(cachedMenus) ? cachedMenus : []);
  const [selectedMenuForVideo, setSelectedMenuForVideo] = useState<'main' | 'special'>('main');

  const clearLocalMenuSwrCache = () => {
    try {
      window.localStorage.removeItem('amol_menu_swr_main');
      window.localStorage.removeItem('amol_menu_swr_special');
      window.localStorage.removeItem('amol_menu_swr_v4_main');
      window.localStorage.removeItem('amol_menu_swr_v4_special');
      window.localStorage.removeItem('amol_swr_kitchen_categories');
      window.localStorage.removeItem('amol_swr_kitchen_categories_v4');
      window.localStorage.setItem('amol_menu_live_bump', String(Date.now()));
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('amol_menu_live');
        ch.postMessage({ type: 'menu_updated', at: Date.now() });
        ch.close();
      }
    } catch {
      // Ignore storage access errors
    }
  };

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
      const [cats, dishList, trashList, pSettings, menus, btnList, ingList, tagList] = await Promise.all([
        adminFetch('/api/admin/categories'),
        adminFetch('/api/admin/dishes'),
        adminFetch('/api/admin/dishes/trash').catch(() => []),
        adminFetch('/api/admin/settings'),
        adminFetch('/api/admin/menus'),
        adminFetch('/api/admin/menu-buttons'),
        adminFetch('/api/admin/ingredients').catch(() => []),
        adminFetch('/api/admin/tags').catch(() => []),
      ]);
      setCategories(cats);
      setDishes(dishList);
      setTrashedDishes(Array.isArray(trashList) ? trashList : []);
      if (Array.isArray(ingList)) setMasterIngredients(ingList);
      if (Array.isArray(tagList)) setMasterTags(tagList);
      setPricingSettings({
        markup: pSettings?.special_markup_percent ?? 10,
        rounding: pSettings?.rounding_step ?? 1,
      });
      if (
        pSettings?.dish_images_mode === 'off' ||
        pSettings?.dish_images_mode === 'selected' ||
        pSettings?.dish_images_mode === 'all'
      ) {
        setDishImagesMode(pSettings.dish_images_mode);
      }
      if (Array.isArray(pSettings?.menu_tabs) || Array.isArray(pSettings?.menu_tabs_order)) {
        setMenuTabs(
          normalizeMenuTabsList(
            pSettings?.menu_tabs || DEFAULT_MENU_TABS,
            pSettings?.menu_tabs_order
          )
        );
      }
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
      whatsapp: { bg_color: '#3A2118', hover_color: '#F58220' },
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

  const mainIngredientSuggestions = useMemo(() => {
    const base = new Set<string>([
      'Paneer',
      'Mixed Veg',
      'Potato',
      'Cashew (Kaju)',
      'Mushroom',
      'Cheese',
      'Rice',
      'Noodles',
      'Babycorn',
      'Cauliflower (Gobi)',
      'Lentils (Dal)',
      'Spinach (Palak)',
      'Sweet Corn',
      'Coffee',
      'Chocolate',
      'Milk & Cream',
    ]);
    for (const d of dishes) {
      const m = String(d.main_ingredient || '').trim();
      if (m) base.add(m);
    }
    return Array.from(base).sort();
  }, [dishes]);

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
      ingredient_note: '',
      ingredients: [],
      gravy_type: 'none',
      main_ingredient: '',
      price_type: 'single',
      base_price: '' as any,
      special_price_override: null,
      variants: [],
      images: [],
      tags: [],
      spice_level: 'none',
      badges: [],
      is_available: 1,
      is_visible: 1,
      show_image: 0,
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
      show_image: dish.show_image ? 1 : 0,
      gravy_type: dish.gravy_type || 'none',
      main_ingredient: dish.main_ingredient || '',
      spice_level: dish.spice_level || 'none',
      tags: Array.isArray(dish.tags) ? dish.tags.filter((t: string) => String(t).trim().toLowerCase() !== 'veg') : [],
      ingredients: Array.isArray(dish.ingredients) ? dish.ingredients : [],
      ingredient_note: dish.ingredient_note || '',
      variants: dish.variants?.length ? dish.variants : [],
      images: dish.images || [],
    });
    setIsDishDrawerOpen(true);
  };

  // Create custom master ingredient from Dish Drawer
  const handleCreateCustomIngredient = async (name: string, groupName: string) => {
    try {
      const res = await adminFetch('/api/admin/ingredients', {
        method: 'POST',
        body: JSON.stringify({ name, group_name: groupName }),
      });
      if (res?.ingredient) {
        setMasterIngredients((prev) => {
          const exists = prev.some(
            (i) => i.name.trim().toLowerCase() === res.ingredient.name.trim().toLowerCase()
          );
          return exists ? prev : [...prev, res.ingredient];
        });
        showToast(res.duplicate ? `Selected existing "${res.ingredient.name}"` : `Added custom ingredient "${res.ingredient.name}"`);
        return res.ingredient;
      }
      return null;
    } catch (err: any) {
      showToast(err.message || 'Failed to add custom ingredient', 'error');
      return null;
    }
  };

  // Create custom reusable dish tag from Dish Drawer
  const handleCreateCustomTag = async (name: string) => {
    try {
      const res = await adminFetch('/api/admin/tags', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      if (res?.tag) {
        setMasterTags((prev) => {
          const exists = prev.some(
            (t) => t.name.trim().toLowerCase() === res.tag.name.trim().toLowerCase()
          );
          return exists ? prev : [...prev, res.tag];
        });
        showToast(res.duplicate ? `Selected existing tag "${res.tag.name}"` : `Created reusable tag "${res.tag.name}"`);
        return res.tag;
      }
      return null;
    } catch (err: any) {
      showToast(err.message || 'Failed to add custom tag', 'error');
      return null;
    }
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
      showToast(`Marked "${dish.name}" ${updated ? 'Visible' : 'Hidden'}`);
    } catch (err: any) {
      setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, is_visible: dish.is_visible } : d)));
      showToast(err.message || 'Failed to update visibility', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Toggle Per-Dish Image Visibility (optimistic UI update)
  const handleToggleDishImage = async (dish: any) => {
    if (busyActionId) return;
    setBusyActionId(dish.id);
    const updated = dish.show_image ? 0 : 1;
    setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, show_image: updated } : d)));
    try {
      await adminFetch(`/api/admin/dishes/${dish.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...dish, show_image: updated }),
      });
      clearLocalMenuSwrCache();
      showToast(`Photo ${updated ? 'enabled' : 'disabled'} for "${dish.name}"`);
    } catch (err: any) {
      setDishes((curr) => curr.map((d) => (d.id === dish.id ? { ...d, show_image: dish.show_image } : d)));
      showToast(err.message || 'Failed to update dish photo visibility', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  // Update Global Dish Images Mode ('off' | 'selected' | 'all')
  const handleChangeDishImagesMode = async (nextMode: 'off' | 'selected' | 'all') => {
    if (savingImagesMode || nextMode === dishImagesMode) return;
    const prevMode = dishImagesMode;
    setDishImagesMode(nextMode);
    setSavingImagesMode(true);
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ dish_images_mode: nextMode }),
      });
      const labelMap = {
        off: 'Off (Ingredients Only)',
        selected: 'Selected Dishes Only',
        all: 'All Dishes Photos ON',
      };
      showToast(`Menu Dish Photos mode set to: ${labelMap[nextMode]}`);
      clearLocalMenuSwrCache();
    } catch (err: any) {
      setDishImagesMode(prevMode);
      showToast(err.message || 'Failed to update menu photo display mode', 'error');
    } finally {
      setSavingImagesMode(false);
    }
  };

  const assignableTabIds = useMemo(
    () => menuTabs.filter((t) => t.kind !== 'all' && t.id !== 'all').map((t) => t.id),
    [menuTabs]
  );

  const applyMenuTabsResult = (res: any, successText?: string) => {
    const rawList = res?.tabs || res?.menu_tabs;
    const rawOrder = res?.menu_tabs_order;
    if (Array.isArray(rawList) || Array.isArray(rawOrder)) {
      setMenuTabs(
        normalizeMenuTabsList(
          rawList || menuTabs,
          Array.isArray(rawOrder) ? rawOrder : menuTabs.map((t) => t.id)
        )
      );
    }
    clearLocalMenuSwrCache();
    if (successText) {
      setMenuTabsStatusMsg({ type: 'success', text: successText });
      showToast(successText);
    }
  };

  const handleSaveMenuTabsOrder = async (nextOrder: MenuTabId[]) => {
    if (savingMenuTabs) return;
    const activeIds = menuTabs.map((t) => t.id);
    const normalized = normalizeMenuTabsOrder(nextOrder, activeIds);
    const prevTabs = menuTabs;
    const tabById = new Map(menuTabs.map((t) => [t.id, t]));
    setSavingMenuTabs(true);
    setMenuTabsStatusMsg(null);
    const optimisticTabs: MenuTabCatalogItem[] = [];
    normalized.forEach((id, idx) => {
      const item = tabById.get(id);
      if (item) optimisticTabs.push({ ...item, sort_order: idx + 1 });
    });
    setMenuTabs(optimisticTabs);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ menu_tabs_order: normalized }),
      });
      applyMenuTabsResult(res, 'Menu tab order saved and applied to live menu.');
    } catch (err: any) {
      setMenuTabs(prevTabs);
      const errMsg = err.message || 'Failed to save menu tab order';
      setMenuTabsStatusMsg({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setSavingMenuTabs(false);
    }
  };

  const handleResetMenuTabsDefault = async () => {
    if (savingMenuTabs) return;
    setSavingMenuTabs(true);
    setMenuTabsStatusMsg(null);
    try {
      const res = await adminFetch('/api/admin/menu-tabs/reset', { method: 'POST' });
      applyMenuTabsResult(res, 'Menu tabs restored to defaults (Main Course first).');
      await refreshCategoriesOnly();
    } catch (err: any) {
      const errMsg = err.message || 'Failed to reset menu tabs';
      setMenuTabsStatusMsg({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setSavingMenuTabs(false);
    }
  };

  const handleOpenAddTab = () => {
    setEditingTab(null);
    setIsTabModalOpen(true);
  };

  const handleOpenEditTab = (tab: MenuTabCatalogItem) => {
    setEditingTab(tab);
    setIsTabModalOpen(true);
  };

  const handleSaveMenuTab = async (payload: MenuTabSavePayload) => {
    if (savingMenuTabs) return;
    setSavingMenuTabs(true);
    setMenuTabsStatusMsg(null);
    try {
      const res = editingTab
        ? await adminFetch(`/api/admin/menu-tabs/${encodeURIComponent(editingTab.id)}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/menu-tabs', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      setIsTabModalOpen(false);
      setEditingTab(null);
      applyMenuTabsResult(
        res,
        editingTab
          ? `Updated menu tab "${payload.label}".`
          : `Added menu tab "${payload.label}" to live menu.`
      );
      if (payload.category_ids !== undefined) {
        await refreshCategoriesOnly();
      }
    } catch (err: any) {
      const errMsg = err.message || 'Failed to save menu tab';
      setMenuTabsStatusMsg({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setSavingMenuTabs(false);
    }
  };

  const handleRequestDeleteTab = (tab: MenuTabCatalogItem) => {
    const isAllTab = tab.kind === 'all' || tab.id === 'all';
    const assignedCategories = isAllTab
      ? []
      : categories.filter(
          (c) =>
            normalizeCategoryGroupId(c.group_id, c.name || c.id, assignableTabIds) === tab.id
        );
    const firstFallbackGroup = menuTabs.find(
      (t) => t.id !== tab.id && t.kind !== 'all' && t.id !== 'all'
    );
    setReassignTabTargetId(firstFallbackGroup?.id || '');
    setDeleteTabState({ tab, assignedCategories });
  };

  const handleConfirmDeleteTab = async () => {
    if (!deleteTabState || savingMenuTabs) return;
    const { tab, assignedCategories } = deleteTabState;
    setSavingMenuTabs(true);
    setMenuTabsStatusMsg(null);
    try {
      const query =
        assignedCategories.length > 0 && reassignTabTargetId
          ? `?reassignToTabId=${encodeURIComponent(reassignTabTargetId)}`
          : '';
      const res = await adminFetch(`/api/admin/menu-tabs/${encodeURIComponent(tab.id)}${query}`, {
        method: 'DELETE',
      });
      setDeleteTabState(null);
      applyMenuTabsResult(res, `Removed menu tab "${tab.label}" from live menu.`);
      if (assignedCategories.length > 0) {
        await refreshCategoriesOnly();
      }
    } catch (err: any) {
      const errMsg = err.message || 'Failed to remove menu tab';
      setMenuTabsStatusMsg({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setSavingMenuTabs(false);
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
    } catch (err: any) {
      setDishes(prevDishes);
      showToast(err.message || 'Failed to reorder dishes', 'error');
    }
  };

  // Category Image Upload via Cloudinary
  const handleCatImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatImage(true);
    try {
      const uploaded = await uploadToCloudinary({
        file,
        folder: 'amol-veg-resto/categories',
        resourceType: 'image',
      });
      setCatForm((prev) => ({
        ...prev,
        image_url: uploaded.url,
        image_public_id: uploaded.public_id,
      }));
      showToast('Category image uploaded.');
    } catch (err: any) {
      showToast(err.message || 'Category image upload failed', 'error');
    } finally {
      setUploadingCatImage(false);
    }
  };

  const handleOpenAddCategory = () => {
    setCatForm({
      name: '',
      description: '',
      group_id: (assignableTabIds[0] || 'main_course') as AssignableMenuTabId,
      visible: true,
      image_url: '',
      image_public_id: null,
    });
    setIsCatModalOpen(true);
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
      clearLocalMenuSwrCache();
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
        clearLocalMenuSwrCache();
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
      clearLocalMenuSwrCache();
      loadAll();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete category', 'error');
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Reorder Categories sequentially (shared by arrow buttons & drag-and-drop)
  const handleReorderCategoriesList = async (nextCats: any[]) => {
    const prevCats = [...categories];
    const normalized = nextCats.map((c, i) => ({ ...c, sort_order: i + 1 }));
    setCategories(normalized);

    try {
      await adminFetch('/api/admin/categories/reorder/batch', {
        method: 'PUT',
        body: JSON.stringify({
          items: normalized.map((c) => ({ id: c.id, sort_order: c.sort_order })),
        }),
      });
      clearLocalMenuSwrCache();
      showToast('Category order updated.');
    } catch (err: any) {
      setCategories(prevCats);
      showToast(err.message || 'Failed to reorder categories', 'error');
    }
  };

  const handleMoveCategoryOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const nextCats = [...categories];
    const [moved] = nextCats.splice(index, 1);
    nextCats.splice(targetIndex, 0, moved);
    await handleReorderCategoriesList(nextCats);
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
              onClick={handleOpenAddCategory}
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
          className={`admin-tab-btn ${activeMenuTab === 'tabs' ? 'active' : ''}`}
          onClick={() => setActiveMenuTab('tabs')}
        >
          <LayoutGrid size={16} />
          <span>Menu Tabs ({menuTabs.length})</span>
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
        <MenuDishesPanel
          isMobileView={isMobileView}
          categories={categories}
          menuTabs={menuTabs}
          filteredDishes={filteredDishes}
          visibleDishes={visibleDishes}
          visibleLimit={visibleLimit}
          setVisibleLimit={setVisibleLimit}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          menuScopeFilter={menuScopeFilter}
          setMenuScopeFilter={setMenuScopeFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          availFilter={availFilter}
          setAvailFilter={setAvailFilter}
          visFilter={visFilter}
          setVisFilter={setVisFilter}
          selectedDishIds={selectedDishIds}
          setSelectedDishIds={setSelectedDishIds}
          dishImagesMode={dishImagesMode}
          onChangeDishImagesMode={handleChangeDishImagesMode}
          savingImagesMode={savingImagesMode}
          enabledDishImagesCount={dishes.filter((d) => Boolean(d.show_image)).length}
          formatVariantRange={formatVariantRange}
          onBulkAction={handleBulkAction}
          onToggleAvailable={handleToggleAvailable}
          onToggleVisible={handleToggleVisible}
          onToggleDishImage={handleToggleDishImage}
          onMoveDishOrder={handleMoveDishOrder}
          onDuplicateDish={handleDuplicateDish}
          onOpenEditDish={handleOpenEditDish}
          onDeleteDish={handleDeleteDish}
        />
      )}

      {/* TAB 2: SHARED CATEGORIES */}
      {activeMenuTab === 'categories' && (
        <MenuCategoriesPanel
          categories={categories}
          dishes={dishes}
          menuTabs={menuTabs}
          onOpenAdd={handleOpenAddCategory}
          onOpenEdit={(cat) => {
            setCatForm({
              id: cat.id,
              name: cat.name,
              description: cat.description || '',
              group_id: normalizeCategoryGroupId(
                cat.group_id,
                cat.name || cat.id,
                assignableTabIds
              ),
              visible: Boolean(cat.visible),
              image_url: cat.image_url || '',
              image_public_id: cat.image_public_id || null,
            });
            setIsCatModalOpen(true);
          }}
          onMoveOrder={handleMoveCategoryOrder}
          onReorderList={handleReorderCategoriesList}
          onDelete={handleDeleteCategory}
        />
      )}

      {/* TAB 2B: MENU TABS CUSTOMIZATION & REORDER */}
      {activeMenuTab === 'tabs' && (
        <MenuTabsPanel
          tabs={menuTabs}
          categories={categories}
          isSaving={savingMenuTabs}
          statusMessage={menuTabsStatusMsg}
          onSaveOrder={handleSaveMenuTabsOrder}
          onResetDefault={handleResetMenuTabsDefault}
          onOpenAdd={handleOpenAddTab}
          onOpenEdit={handleOpenEditTab}
          onRequestDelete={handleRequestDeleteTab}
        />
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
        <MenuTrashPanel
          trashedDishes={trashedDishes}
          busyActionId={busyActionId}
          onRestore={handleRestoreDish}
          onPermanentDelete={handlePermanentDeleteDish}
        />
      )}

      {/* CSV IMPORT PREVIEW MODAL */}
      <MenuCsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        existingDishes={dishes}
        categories={categories}
        onImported={(msg) => {
          showToast(msg);
          clearLocalMenuSwrCache();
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
        menuTabs={menuTabs}
        masterIngredients={masterIngredients}
        onCreateCustomIngredient={handleCreateCustomIngredient}
        masterTags={masterTags}
        onCreateCustomTag={handleCreateCustomTag}
        mainIngredientSuggestions={mainIngredientSuggestions}
        dishImagesMode={dishImagesMode}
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
        uploadingCatImage={uploadingCatImage}
        onCatImageFileChange={handleCatImageFileChange}
        onCloseCatModal={() => !isSavingCategory && setIsCatModalOpen(false)}
        onSaveCategory={handleSaveCategory}
        deleteCatChoice={deleteCatChoice}
        categories={categories}
        menuTabs={menuTabs}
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

      {/* MENU TAB ADD / EDIT / DELETE MODAL */}
      <MenuTabModal
        isOpen={isTabModalOpen}
        editingTab={editingTab}
        existingTabs={menuTabs}
        categories={categories}
        dishes={dishes}
        isSaving={savingMenuTabs}
        onClose={() => {
          if (!savingMenuTabs) {
            setIsTabModalOpen(false);
            setEditingTab(null);
          }
        }}
        onSave={handleSaveMenuTab}
        deleteState={deleteTabState}
        reassignToTabId={reassignTabTargetId}
        setReassignToTabId={setReassignTabTargetId}
        onConfirmDelete={handleConfirmDeleteTab}
        onCancelDelete={() => !savingMenuTabs && setDeleteTabState(null)}
      />
    </div>
  );
};
