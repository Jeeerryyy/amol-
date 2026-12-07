declare module '*/menuTabs.config.js' {
  export type MenuTabId = 'all' | 'fast_food' | 'starters' | 'main_course';

  export interface MenuTabCatalogItem {
    id: MenuTabId;
    label: string;
    description: string;
  }

  export const MENU_TAB_IDS: MenuTabId[];
  export const DEFAULT_MENU_TABS_ORDER: MenuTabId[];
  export const MENU_TABS_CATALOG: MenuTabCatalogItem[];

  export function isValidMenuTabsOrder(value: unknown): value is MenuTabId[];
  export function normalizeMenuTabsOrder(raw: unknown): MenuTabId[];
}
