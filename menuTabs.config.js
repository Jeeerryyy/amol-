/**
 * Shared Menu Category Tabs Configuration & Order Validation
 * Used by backend migrations/routes/validation, prerendering, and the admin panel UI.
 */

export const MENU_TAB_IDS = ['main_course', 'starters', 'fast_food', 'all'];

export const DEFAULT_MENU_TABS_ORDER = ['main_course', 'starters', 'fast_food', 'all'];

export const ASSIGNABLE_MENU_TABS = ['main_course', 'starters', 'fast_food'];

export const CHINESE_SUBGROUP_CATEGORY_IDS = ['chinese-starters', 'noodles', 'chinese-rice'];

export const MENU_TABS_CATALOG = [
  {
    id: 'main_course',
    label: 'Main Course',
    description: 'Amol Veg Special, Paneer Main Course, Main Course, Kaju Special, Rice, Biryani, Roti & Naan, Parathas & Raita.',
  },
  {
    id: 'starters',
    label: 'Starter',
    description: 'Soups, Masala Papad, Salads, Paneer Starters & Chinese (Chinese Starters, Noodles, Chinese Rice).',
  },
  {
    id: 'fast_food',
    label: 'Fast Food',
    description: 'Pizza, Grill Sandwiches, Burgers, French Fries, Beverages, Ice Cream & Brownie.',
  },
  {
    id: 'all',
    label: 'All',
    description: 'Shows every visible category across the entire menu.',
  },
];

const VALID_TAB_SET = new Set(MENU_TAB_IDS);
const ASSIGNABLE_TAB_SET = new Set(ASSIGNABLE_MENU_TABS);

export const CATEGORY_GROUP_BY_ID = {
  'amol-veg-special': 'main_course',
  'paneer-main-course': 'main_course',
  'main-course': 'main_course',
  'kaju-special': 'main_course',
  'rice': 'main_course',
  'biryani': 'main_course',
  'roti-naan': 'main_course',
  'parathas': 'main_course',
  'raita': 'main_course',
  'soups': 'starters',
  'masala-papad': 'starters',
  'salads': 'starters',
  'paneer-starters': 'starters',
  'chinese-starters': 'starters',
  'noodles': 'starters',
  'chinese-rice': 'starters',
  'pizza': 'fast_food',
  'grill-sandwiches': 'fast_food',
  'burgers': 'fast_food',
  'french-fries': 'fast_food',
  'beverages': 'fast_food',
  'ice-cream': 'fast_food',
  'brownie': 'fast_food',
};

export const LEGACY_CATEGORY_ALIASES = {
  'cold-coffee': 'beverages',
  'milkshake': 'beverages',
  'milk-shake': 'beverages',
  'drinks': 'beverages',
  'cold-drinks': 'beverages',
  'ice-cream---cold-drinks': 'ice-cream',
  'ice-cream-cold-drinks': 'ice-cream',
  'ice-cream-&-cold-drinks': 'ice-cream',
  'boondi-raita': 'raita',
  'salad': 'salads',
  'green-salad': 'salads',
  'tomato-salad': 'salads',
  'kakdi-salad': 'salads',
  'chinese': 'chinese-starters',
  'chinese-group': 'chinese-starters',
  'soup': 'soups',
  'grill-sandwich': 'grill-sandwiches',
  'burger': 'burgers',
  'starters': 'masala-papad',
  'starter': 'masala-papad',
  'tandoori-starters': 'paneer-starters',
  'punjabi-dishes': 'main-course',
  'amol-special-dishes': 'amol-veg-special',
  'bhartiya-roti': 'roti-naan',
  'tandoori-roti---naan': 'roti-naan',
  'tandoori-roti-naan': 'roti-naan',
  'tandoori-roti-&-naan': 'roti-naan',
};

export function isValidMenuTabsOrder(value) {
  if (!Array.isArray(value) || value.length !== MENU_TAB_IDS.length) return false;
  const seen = new Set();
  for (const item of value) {
    if (typeof item !== 'string' || !VALID_TAB_SET.has(item) || seen.has(item)) {
      return false;
    }
    seen.add(item);
  }
  return seen.size === MENU_TAB_IDS.length;
}

export function normalizeMenuTabsOrder(raw) {
  let candidate = raw;
  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate);
    } catch {
      return [...DEFAULT_MENU_TABS_ORDER];
    }
  }
  if (isValidMenuTabsOrder(candidate)) {
    return [...candidate];
  }
  return [...DEFAULT_MENU_TABS_ORDER];
}

export function isValidCategoryGroupId(value) {
  return typeof value === 'string' && ASSIGNABLE_TAB_SET.has(value);
}

export function normalizeCategoryGroupId(rawGroupId, catIdOrName = '') {
  if (typeof rawGroupId === 'string') {
    const clean = rawGroupId.trim().toLowerCase();
    if (ASSIGNABLE_TAB_SET.has(clean)) return clean;
  }
  const slug = String(catIdOrName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (CATEGORY_GROUP_BY_ID[slug]) return CATEGORY_GROUP_BY_ID[slug];
  const lower = String(catIdOrName || '').trim().toLowerCase();
  if (/sandwich|pizza|fries|burger|fast|beverage|coffee|shake|brownie|ice cream|drink|dessert/.test(lower)) {
    return 'fast_food';
  }
  if (/masala papad|salad|starter|soup|tikka\s*snack|kabab|chinese|noodle/.test(lower)) {
    return 'starters';
  }
  return 'main_course';
}
