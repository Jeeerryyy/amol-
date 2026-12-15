/**
 * Shared Menu Category Tabs Configuration, Icons & Order Validation
 * Used by backend migrations/routes/validation, prerendering, public menu, and the admin panel UI.
 */

export const MENU_TAB_IDS = ['main_course', 'starters', 'fast_food', 'all'];

export const DEFAULT_MENU_TABS_ORDER = ['main_course', 'starters', 'fast_food', 'all'];

export const ASSIGNABLE_MENU_TABS = ['main_course', 'starters', 'fast_food'];

export const CHINESE_SUBGROUP_CATEGORY_IDS = ['chinese', 'chinese-starters', 'noodles', 'chinese-rice'];

export const MENU_TAB_ICON_SVGS = {
  cloche: `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="8.2" r="1.7"/><path d="M5.5 22C5.5 15.1 10 10.2 16 10.2C22 10.2 26.5 15.1 26.5 22"/><path d="M19.2 13.4C21.5 14.5 23 16.6 23.4 19.2"/><rect x="3.8" y="22" width="24.4" height="3.2" rx="1.6"/></svg>`,
  fries: `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.8 12.8L11 26.5H21L23.2 12.8"/><path d="M8.8 12.8Q16 15.1 23.2 12.8"/><path d="M9.6 12.8L8.4 7.8L10.8 7.3L12.1 13.2"/><path d="M12.4 13.3L12.1 6.2L14.5 6.1L14.7 13.6"/><path d="M15.1 13.6V5.5H17.5V13.6"/><path d="M17.9 13.6L18.1 6.1L20.5 6.3L20.2 13.2"/><path d="M20.5 13.1L21.7 7.4L23.9 7.9L22.6 12.8"/></svg>`,
  burger: `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 13C5.5 8.1 9.8 5.2 16 5.2C22.2 5.2 26.5 8.1 26.5 13H5.5Z"/><circle cx="12" cy="9.2" r="0.7" fill="currentColor" stroke="none"/><circle cx="16" cy="8.1" r="0.7" fill="currentColor" stroke="none"/><circle cx="20" cy="9.2" r="0.7" fill="currentColor" stroke="none"/><path d="M4.8 16Q7.3 14.2 9.8 16T14.8 16T19.8 16T24.8 16T27.2 16"/><rect x="5" y="18.6" width="22" height="3" rx="1.5"/><path d="M6.2 21.8H25.8V23.8C25.8 25.8 24.2 26.8 22.2 26.8H9.8C7.8 26.8 6.2 25.8 6.2 23.8V21.8Z"/></svg>`,
  grid: `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2.5"/><rect x="18" y="5" width="9" height="9" rx="2.5"/><rect x="5" y="18" width="9" height="9" rx="2.5"/><rect x="18" y="18" width="9" height="9" rx="2.5"/></svg>`,
  utensils: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`,
  pizza: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 11h.01"/><path d="M11 15h.01"/><path d="M16 16h.01"/><path d="m2 16 20 6-6-20A20 20 0 0 0 2 16"/><path d="M5.71 17.11a17.04 17.04 0 0 1 11.4-11.4"/></svg>`,
  coffee: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>`,
  icecream: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11"/><path d="M17 7A5 5 0 0 0 7 7"/><path d="M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4"/></svg>`,
  soup: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"/><path d="M7 21h10"/><path d="M19.5 12 22 6"/><path d="M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62"/><path d="M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62"/><path d="M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62"/></svg>`,
  flame: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  leaf: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  platter: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2"/><path d="M12 19v2"/><path d="M3 12h2"/><path d="M19 12h2"/></svg>`,
  sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>`,
};

export const MENU_TAB_ICON_OPTIONS = [
  { id: 'cloche', label: 'Main Platter' },
  { id: 'fries', label: 'Starter Snacks' },
  { id: 'burger', label: 'Fast Food' },
  { id: 'grid', label: 'All Menu' },
  { id: 'utensils', label: 'Dining' },
  { id: 'pizza', label: 'Pizza & Snacks' },
  { id: 'coffee', label: 'Drinks & Coffee' },
  { id: 'icecream', label: 'Desserts & Sweets' },
  { id: 'soup', label: 'Chinese & Soups' },
  { id: 'flame', label: 'Tandoor & Spicy' },
  { id: 'leaf', label: 'Jain & Salads' },
  { id: 'platter', label: 'Thali & Combos' },
  { id: 'sparkles', label: 'Specials' },
];

export const MENU_TAB_ICON_KEYS = MENU_TAB_ICON_OPTIONS.map((opt) => opt.id);
const VALID_ICON_SET = new Set(MENU_TAB_ICON_KEYS);

export function getMenuTabIconSvg(iconKey) {
  const key = typeof iconKey === 'string' && VALID_ICON_SET.has(iconKey) ? iconKey : 'utensils';
  return MENU_TAB_ICON_SVGS[key] || MENU_TAB_ICON_SVGS.utensils;
}

export const MENU_TABS_CATALOG = [
  {
    id: 'main_course',
    label: 'Main Course',
    description: 'Main Course, Panjabi Dishes, Paneer Main Course, Kaju Special, Amol Special Dishes, Rice, Raita, Bhartiya Roti & Tandoori Roti.',
    icon: 'cloche',
    kind: 'group',
  },
  {
    id: 'starters',
    label: 'Starter',
    description: 'Starter, Paneer Starter, Tandoori, Soup & Chinese (Chinese, Noodles, Chinese Rice).',
    icon: 'fries',
    kind: 'group',
  },
  {
    id: 'fast_food',
    label: 'Fast Food',
    description: 'Grill Sandwich, French Fries, Cold Coffee, Brownie, Pizza, Burger, Milk Shake & Ice Cream.',
    icon: 'burger',
    kind: 'group',
  },
  {
    id: 'all',
    label: 'All',
    description: 'Shows every visible category across the entire menu.',
    icon: 'grid',
    kind: 'all',
  },
];

export const DEFAULT_MENU_TABS = MENU_TABS_CATALOG.map((item, idx) => ({
  ...item,
  sort_order: idx + 1,
}));

const DEFAULT_TAB_MAP = new Map(MENU_TABS_CATALOG.map((item) => [item.id, item]));
const VALID_TAB_SET = new Set(MENU_TAB_IDS);
const ASSIGNABLE_TAB_SET = new Set(ASSIGNABLE_MENU_TABS);

export const CATEGORY_GROUP_BY_ID = {
  'grill-sandwich': 'fast_food',
  'french-fries': 'fast_food',
  'cold-coffee': 'fast_food',
  'brownie': 'fast_food',
  'pizza': 'fast_food',
  'burger': 'fast_food',
  'milk-shake': 'fast_food',
  'ice-cream': 'fast_food',
  'starter': 'starters',
  'paneer-starter': 'starters',
  'chinese': 'starters',
  'tandoori': 'starters',
  'soup': 'starters',
  'chinese-rice': 'starters',
  'noodles': 'starters',
  'main-course': 'main_course',
  'panjabi-dishes': 'main_course',
  'paneer-main-course': 'main_course',
  'kaju-special': 'main_course',
  'amol-special-dishes': 'main_course',
  'rice': 'main_course',
  'raita': 'main_course',
  'bhartiya-roti': 'main_course',
  'tandoori-roti': 'main_course',
  // Legacy v2/v4 IDs retained for backward compatibility
  'amol-veg-special': 'main_course',
  'biryani': 'main_course',
  'roti-naan': 'main_course',
  'parathas': 'main_course',
  'soups': 'starters',
  'masala-papad': 'starters',
  'salads': 'starters',
  'paneer-starters': 'starters',
  'chinese-starters': 'starters',
  'grill-sandwiches': 'fast_food',
  'burgers': 'fast_food',
  'beverages': 'fast_food',
};

export const LEGACY_CATEGORY_ALIASES = {
  'beverages': 'cold-coffee',
  'milkshake': 'milk-shake',
  'milkshakes': 'milk-shake',
  'drinks': 'ice-cream',
  'cold-drinks': 'ice-cream',
  'ice-cream---cold-drinks': 'ice-cream',
  'ice-cream-cold-drinks': 'ice-cream',
  'ice-cream-&-cold-drinks': 'ice-cream',
  'boondi-raita': 'raita',
  'salads': 'starter',
  'salad': 'starter',
  'green-salad': 'starter',
  'tomato-salad': 'starter',
  'kakdi-salad': 'starter',
  'masala-papad': 'starter',
  'parathas': 'starter',
  'starters': 'starter',
  'chinese-starters': 'chinese',
  'chinese-group': 'chinese',
  'soups': 'soup',
  'grill-sandwiches': 'grill-sandwich',
  'burgers': 'burger',
  'paneer-starters': 'paneer-starter',
  'tandoori-starters': 'tandoori',
  'punjabi-dishes': 'panjabi-dishes',
  'amol-veg-special': 'amol-special-dishes',
  'biryani': 'rice',
  'roti-naan': 'tandoori-roti',
  'tandoori-roti---naan': 'tandoori-roti',
  'tandoori-roti-naan': 'tandoori-roti',
  'tandoori-roti-&-naan': 'tandoori-roti',
};

export function slugifyMenuTabId(raw, existingIds = []) {
  const existing = new Set((existingIds || []).map((id) => String(id).toLowerCase()));
  let base = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  if (!base || base === 'all' || base === 'unassigned') {
    base = 'custom_tab';
  }
  let candidate = base;
  let counter = 2;
  while (existing.has(candidate)) {
    candidate = `${base.slice(0, 32)}_${counter++}`;
  }
  return candidate;
}

export function normalizeMenuTabRecord(raw, fallbackSort = 1) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  const label = String(raw.label || '').trim();
  if (!id || !label) return null;
  const builtin = DEFAULT_TAB_MAP.get(id);
  const kind = raw.kind === 'all' || id === 'all' ? 'all' : 'group';
  const rawIcon = typeof raw.icon === 'string' ? raw.icon.trim() : '';
  const icon = VALID_ICON_SET.has(rawIcon) ? rawIcon : (builtin?.icon || (kind === 'all' ? 'grid' : 'utensils'));
  const description =
    typeof raw.description === 'string' && raw.description.trim()
      ? raw.description.trim()
      : (builtin?.description || (kind === 'all' ? 'Shows every visible category across the entire menu.' : ''));
  const sortOrder = Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : fallbackSort;
  return {
    id,
    label,
    description,
    icon,
    kind,
    sort_order: sortOrder,
  };
}

export function normalizeMenuTabsList(rawTabs, fallbackOrder = DEFAULT_MENU_TABS_ORDER) {
  if (Array.isArray(rawTabs) && rawTabs.length > 0) {
    const seen = new Set();
    const cleaned = [];
    for (let i = 0; i < rawTabs.length; i++) {
      const item = normalizeMenuTabRecord(rawTabs[i], i + 1);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      cleaned.push(item);
    }
    if (cleaned.length > 0) {
      return cleaned.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    }
  }
  const order = normalizeMenuTabsOrder(fallbackOrder);
  return order
    .map((id, idx) => {
      const meta = DEFAULT_TAB_MAP.get(id);
      return meta ? { ...meta, sort_order: idx + 1 } : null;
    })
    .filter(Boolean);
}

export function isValidMenuTabsOrder(value, allowedIds = MENU_TAB_IDS) {
  const validSet = new Set(Array.isArray(allowedIds) && allowedIds.length > 0 ? allowedIds : MENU_TAB_IDS);
  if (!Array.isArray(value) || value.length !== validSet.size) return false;
  const seen = new Set();
  for (const item of value) {
    if (typeof item !== 'string' || !validSet.has(item) || seen.has(item)) {
      return false;
    }
    seen.add(item);
  }
  return seen.size === validSet.size;
}

export function normalizeMenuTabsOrder(raw, allowedIds = null) {
  const targetList = Array.isArray(allowedIds) && allowedIds.length > 0 ? allowedIds : DEFAULT_MENU_TABS_ORDER;
  let candidate = raw;
  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate);
    } catch {
      return [...targetList];
    }
  }
  if (isValidMenuTabsOrder(candidate, targetList)) {
    return [...candidate];
  }
  return [...targetList];
}

export function isValidCategoryGroupId(value, allowedGroupIds = null) {
  if (typeof value !== 'string' || !value.trim()) return false;
  const allowedSet =
    Array.isArray(allowedGroupIds) && allowedGroupIds.length > 0
      ? new Set(allowedGroupIds)
      : ASSIGNABLE_TAB_SET;
  return allowedSet.has(value);
}

export function normalizeCategoryGroupId(rawGroupId, catIdOrName = '', allowedGroupIds = null) {
  const allowedList =
    Array.isArray(allowedGroupIds) && allowedGroupIds.length > 0
      ? allowedGroupIds
      : ASSIGNABLE_MENU_TABS;
  const allowedSet = new Set(allowedList);

  if (typeof rawGroupId === 'string') {
    const clean = rawGroupId.trim().toLowerCase();
    if (allowedSet.has(clean)) return clean;
  }

  const slug = String(catIdOrName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (CATEGORY_GROUP_BY_ID[slug] && allowedSet.has(CATEGORY_GROUP_BY_ID[slug])) {
    return CATEGORY_GROUP_BY_ID[slug];
  }

  const lower = String(catIdOrName || '').trim().toLowerCase();
  if (/sandwich|pizza|fries|burger|fast|beverage|coffee|shake|brownie|ice cream|drink|dessert/.test(lower)) {
    if (allowedSet.has('fast_food')) return 'fast_food';
  }
  if (/masala papad|salad|starter|soup|tikka\s*snack|kabab|chinese|noodle/.test(lower)) {
    if (allowedSet.has('starters')) return 'starters';
  }
  if (allowedSet.has('main_course')) return 'main_course';
  return allowedList[0] || 'main_course';
}
