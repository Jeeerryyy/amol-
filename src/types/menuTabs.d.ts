declare module '*/menuTabs.config.js' {
  export type MenuTabId = 'main_course' | 'starters' | 'fast_food' | 'all';
  export type AssignableMenuTabId = 'main_course' | 'starters' | 'fast_food';

  export interface MenuTabCatalogItem {
    id: MenuTabId;
    label: string;
    description: string;
  }

  export const MENU_TAB_IDS: MenuTabId[];
  export const DEFAULT_MENU_TABS_ORDER: MenuTabId[];
  export const ASSIGNABLE_MENU_TABS: AssignableMenuTabId[];
  export const CHINESE_SUBGROUP_CATEGORY_IDS: string[];
  export const MENU_TABS_CATALOG: MenuTabCatalogItem[];
  export const CATEGORY_GROUP_BY_ID: Record<string, AssignableMenuTabId>;
  export const LEGACY_CATEGORY_ALIASES: Record<string, string>;

  export function isValidMenuTabsOrder(value: unknown): value is MenuTabId[];
  export function normalizeMenuTabsOrder(raw: unknown): MenuTabId[];
  export function isValidCategoryGroupId(value: unknown): value is AssignableMenuTabId;
  export function normalizeCategoryGroupId(rawGroupId: unknown, catIdOrName?: string): AssignableMenuTabId;
}
