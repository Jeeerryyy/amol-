declare module '*/menuTabs.config.js' {
  export type MenuTabId = string;
  export type AssignableMenuTabId = string;
  export type MenuTabKind = 'group' | 'all';

  export interface MenuTabCatalogItem {
    id: string;
    label: string;
    description: string;
    icon: string;
    kind: MenuTabKind;
    sort_order?: number;
    categoryCount?: number;
  }

  export interface MenuTabIconOption {
    id: string;
    label: string;
  }

  export const MENU_TAB_IDS: string[];
  export const DEFAULT_MENU_TABS_ORDER: string[];
  export const ASSIGNABLE_MENU_TABS: string[];
  export const CHINESE_SUBGROUP_CATEGORY_IDS: string[];
  export const MENU_TABS_CATALOG: MenuTabCatalogItem[];
  export const DEFAULT_MENU_TABS: MenuTabCatalogItem[];
  export const MENU_TAB_ICON_SVGS: Record<string, string>;
  export const MENU_TAB_ICON_OPTIONS: MenuTabIconOption[];
  export const MENU_TAB_ICON_KEYS: string[];
  export const CATEGORY_GROUP_BY_ID: Record<string, string>;
  export const LEGACY_CATEGORY_ALIASES: Record<string, string>;

  export function getMenuTabIconSvg(iconKey?: string): string;
  export function slugifyMenuTabId(raw: string, existingIds?: string[]): string;
  export function normalizeMenuTabRecord(raw: unknown, fallbackSort?: number): MenuTabCatalogItem | null;
  export function normalizeMenuTabsList(rawTabs: unknown, fallbackOrder?: string[]): MenuTabCatalogItem[];
  export function isValidMenuTabsOrder(value: unknown, allowedIds?: string[]): value is string[];
  export function normalizeMenuTabsOrder(raw: unknown, allowedIds?: string[] | null): string[];
  export function isValidCategoryGroupId(value: unknown, allowedGroupIds?: string[] | null): boolean;
  export function normalizeCategoryGroupId(
    rawGroupId: unknown,
    catIdOrName?: string,
    allowedGroupIds?: string[] | null
  ): string;
}
