/**
 * Shared Menu Category Tabs Configuration & Order Validation
 * Used by backend migrations/routes/validation, prerendering, and the admin panel UI.
 */

export const MENU_TAB_IDS = ['all', 'fast_food', 'starters', 'main_course'];

export const DEFAULT_MENU_TABS_ORDER = ['all', 'fast_food', 'starters', 'main_course'];

export const MENU_TABS_CATALOG = [
  {
    id: 'all',
    label: 'All',
    description: 'Shows every visible category across the entire menu.',
  },
  {
    id: 'fast_food',
    label: 'Fast Food',
    description: 'Pizza, Grill Sandwiches, French Fries, Burgers, Cold Coffee, Milkshakes & Drinks.',
  },
  {
    id: 'starters',
    label: 'Starter',
    description: 'Masala Papad, Paneer Starters, Chinese Starters & Soups.',
  },
  {
    id: 'main_course',
    label: 'Main Course',
    description: 'Rice, Noodles, Main Course, Paneer Specials, Kaju, Biryani, Roti & Parathas.',
  },
];

const VALID_TAB_SET = new Set(MENU_TAB_IDS);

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
