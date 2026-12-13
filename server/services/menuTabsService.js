import { query, withTransaction } from '../db/connection.js';
import {
  ASSIGNABLE_MENU_TABS,
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  MENU_TAB_ICON_KEYS,
  normalizeCategoryGroupId,
  normalizeMenuTabRecord,
  normalizeMenuTabsOrder,
} from '../../menuTabs.config.js';

const VALID_ICON_SET = new Set(MENU_TAB_ICON_KEYS);

/**
 * Ensures menu_tabs has at least the default tabs if empty, respecting any existing settings.menu_tabs_order.
 */
export async function ensureMenuTabsSeeded() {
  let rows = await query(
    'SELECT id, label, description, icon, kind, sort_order, created_at, updated_at FROM menu_tabs ORDER BY sort_order ASC, created_at ASC'
  );
  if (rows.length > 0) {
    return rows.map((r, idx) => normalizeMenuTabRecord(r, idx + 1)).filter(Boolean);
  }

  const [orderRow] = await query("SELECT value FROM settings WHERE key = 'menu_tabs_order' LIMIT 1");
  const initialOrder = normalizeMenuTabsOrder(orderRow?.value);
  const rankById = new Map(initialOrder.map((id, idx) => [id, idx + 1]));
  const orderedDefaults = [...DEFAULT_MENU_TABS].sort(
    (a, b) => (rankById.get(a.id) ?? 99) - (rankById.get(b.id) ?? 99)
  );
  const nowIso = new Date().toISOString();

  await withTransaction(async () => {
    const recheck = await query('SELECT COUNT(*) AS count FROM menu_tabs');
    if (Number(recheck?.[0]?.count || 0) === 0) {
      for (let i = 0; i < orderedDefaults.length; i++) {
        const tab = orderedDefaults[i];
        await query(
          'INSERT INTO menu_tabs (id, label, description, icon, kind, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING',
          [tab.id, tab.label, tab.description || '', tab.icon || 'utensils', tab.kind || 'group', i + 1, nowIso, nowIso]
        );
      }
    }
  });

  rows = await query(
    'SELECT id, label, description, icon, kind, sort_order, created_at, updated_at FROM menu_tabs ORDER BY sort_order ASC, created_at ASC'
  );
  return rows.map((r, idx) => normalizeMenuTabRecord(r, idx + 1)).filter(Boolean);
}

/**
 * Returns ordered menu tab definitions with fallback if DB is temporarily unavailable.
 */
export async function getMenuTabs() {
  const tabs = await ensureMenuTabsSeeded();
  return tabs.length > 0 ? tabs : DEFAULT_MENU_TABS.map((t, i) => ({ ...t, sort_order: i + 1 }));
}

export function getAssignableTabIds(tabs) {
  return (tabs || [])
    .filter((t) => t && t.kind !== 'all' && t.id !== 'all')
    .map((t) => t.id);
}

export function sanitizeTabIcon(icon, fallback = 'utensils') {
  const clean = typeof icon === 'string' ? icon.trim() : '';
  return VALID_ICON_SET.has(clean) ? clean : fallback;
}

export async function syncMenuTabsOrderSetting(orderedIds, now = new Date().toISOString()) {
  const cleanOrder = (orderedIds || []).map((id) => String(id));
  const isDefaultTabs = JSON.stringify(cleanOrder) === JSON.stringify(DEFAULT_MENU_TABS_ORDER);
  await query(
    "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_order', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
    [JSON.stringify(cleanOrder), now]
  );
  await query(
    "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_custom_order_saved', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
    [isDefaultTabs ? '0' : '1', now]
  );
}

export function validateTabsOrderAgainstActive(orderIds, activeTabs) {
  const activeIds = (activeTabs || []).map((t) => t.id);
  const activeSet = new Set(activeIds);
  if (!Array.isArray(orderIds) || orderIds.length !== activeSet.size) {
    return {
      valid: false,
      error: `menu_tabs_order must include all ${activeSet.size} active menu tabs (${activeIds.join(', ')}) exactly once`,
    };
  }
  const seen = new Set();
  for (const id of orderIds) {
    if (typeof id !== 'string' || !activeSet.has(id) || seen.has(id)) {
      return {
        valid: false,
        error: `menu_tabs_order must include all ${activeSet.size} active menu tabs (${activeIds.join(', ')}) without duplicates or unknown IDs`,
      };
    }
    seen.add(id);
  }
  return { valid: true };
}

/**
 * Persists a validated order array to menu_tabs.sort_order and settings.menu_tabs_order inside a transaction.
 */
export async function applyMenuTabsOrder(orderIds, activeTabs = null) {
  const currentTabs = activeTabs || (await getMenuTabs());
  const check = validateTabsOrderAgainstActive(orderIds, currentTabs);
  if (!check.valid) {
    const err = new Error(check.error);
    err.statusCode = 400;
    throw err;
  }

  const now = new Date().toISOString();
  await withTransaction(async () => {
    for (let i = 0; i < orderIds.length; i++) {
      await query('UPDATE menu_tabs SET sort_order = $1, updated_at = $2 WHERE id = $3', [
        i + 1,
        now,
        orderIds[i],
      ]);
    }
    await syncMenuTabsOrderSetting(orderIds, now);
  });

  return getMenuTabs();
}

/**
 * Re-normalizes categories.group_id against active assignable tab IDs.
 */
export function normalizeCategoryWithTabs(cat, assignableIds) {
  return {
    ...cat,
    group_id: normalizeCategoryGroupId(
      cat.group_id,
      cat.name || cat.id,
      assignableIds && assignableIds.length > 0 ? assignableIds : ASSIGNABLE_MENU_TABS
    ),
  };
}
