import express from 'express';
import crypto from 'crypto';
import { query, withTransaction } from '../../db/connection.js';
import { deleteUnreferencedAssets } from '../../services/mediaService.js';
import { parseJsonArray } from '../../lib/json.js';
import {
  calculateSpecialPrice,
  getPricingSettings,
} from '../../services/pricingService.js';
import { clearPublicCache } from '../../lib/publicCache.js';
import { isSafeActionUrl, isSafeHexColor, isSafeMediaUrl } from './shared.js';
import {
  DEFAULT_MASTER_INGREDIENTS,
  INGREDIENT_GROUP_ORDER,
  normalizeIngredientList,
  slugifyIngredientId,
} from '../../data/ingredientsCatalog.js';
import {
  DEFAULT_MASTER_TAGS,
  normalizeDishTagsAndSpice,
  normalizeGravyType,
  normalizeMainIngredient,
  slugifyTagId,
} from '../../data/tagsCatalog.js';
import { ingredientSchema, tagSchema } from '../../validation/schemas.js';
import {
  ASSIGNABLE_MENU_TABS,
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  isValidCategoryGroupId,
  normalizeCategoryGroupId,
  slugifyMenuTabId,
} from '../../../menuTabs.config.js';
import {
  applyMenuTabsOrder,
  getAssignableTabIds,
  getMenuTabs,
  normalizeCategoryWithTabs,
  sanitizeTabIcon,
  syncMenuTabsOrderSetting,
} from '../../services/menuTabsService.js';
import { menuTabCreateSchema, menuTabUpdateSchema } from '../../validation/schemas.js';
import { parseSchemaBody } from './shared.js';

const router = express.Router();

async function syncCustomMasterTags(tagNames) {
  if (!Array.isArray(tagNames) || tagNames.length === 0) return;
  const now = new Date().toISOString();
  const existingRows = await query('SELECT name FROM master_tags');
  const existingSet = new Set(existingRows.map((r) => String(r.name || '').trim().toLowerCase()));
  let sortIdx = existingRows.length + 10;
  for (const name of tagNames) {
    const clean = String(name || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.toLowerCase() === 'veg') continue;
    if (existingSet.has(clean.toLowerCase())) continue;
    existingSet.add(clean.toLowerCase());
    const id = `${slugifyTagId(clean)}_${crypto.randomBytes(3).toString('hex')}`;
    await query(
      'INSERT INTO master_tags (id, name, hint, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
      [id, clean, '', 1, sortIdx++, now]
    );
  }
}

// ============================================================================
// MASTER TAGS CATALOG CRUD
// ============================================================================
router.get('/tags', async (_req, res, next) => {
  try {
    let rows = await query(
      'SELECT * FROM master_tags ORDER BY is_custom ASC, sort_order ASC, name ASC'
    );
    if (rows.length === 0 && DEFAULT_MASTER_TAGS.length > 0) {
      const now = new Date().toISOString();
      for (const tag of DEFAULT_MASTER_TAGS) {
        await query(
          'INSERT INTO master_tags (id, name, hint, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
          [tag.id, tag.name, tag.hint || '', 0, tag.sort_order, now]
        );
      }
      rows = await query(
        'SELECT * FROM master_tags ORDER BY is_custom ASC, sort_order ASC, name ASC'
      );
    }
    return res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/tags', async (req, res, next) => {
  try {
    const parsed = tagSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid tag data' });
    }
    const cleanName = parsed.data.name.replace(/\s+/g, ' ').trim();
    if (cleanName.toLowerCase() === 'veg') {
      return res.status(400).json({ error: 'All dishes are already pure vegetarian.' });
    }
    const cleanHint = String(parsed.data.hint || '').trim().slice(0, 120);

    const existing = await query('SELECT * FROM master_tags WHERE LOWER(name) = $1 LIMIT 1', [
      cleanName.toLowerCase(),
    ]);
    if (existing.length > 0) {
      return res.json({ success: true, duplicate: true, tag: existing[0] });
    }

    const id = `${slugifyTagId(cleanName)}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const [maxRow] = await query('SELECT COALESCE(MAX(sort_order), 50) AS max_sort FROM master_tags');
    const sortOrder = Number(maxRow?.max_sort || 50) + 1;

    await query(
      'INSERT INTO master_tags (id, name, hint, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, cleanName, cleanHint, 1, sortOrder, now]
    );
    clearPublicCache('menu');
    const [created] = await query('SELECT * FROM master_tags WHERE id = $1', [id]);
    return res.status(201).json({ success: true, tag: created });
  } catch (err) {
    next(err);
  }
});

router.delete('/tags/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM master_tags WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }
    if (!Number(rows[0].is_custom)) {
      return res.status(400).json({ error: 'Built-in master tags cannot be deleted.' });
    }
    await query('DELETE FROM master_tags WHERE id = $1', [id]);
    clearPublicCache('menu');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// MASTER INGREDIENTS CATALOG CRUD
// ============================================================================
router.get('/ingredients', async (_req, res, next) => {
  try {
    let rows = await query(
      'SELECT * FROM ingredients ORDER BY is_custom ASC, sort_order ASC, name ASC'
    );
    if (rows.length === 0 && DEFAULT_MASTER_INGREDIENTS.length > 0) {
      const now = new Date().toISOString();
      for (const ing of DEFAULT_MASTER_INGREDIENTS) {
        await query(
          'INSERT INTO ingredients (id, name, group_name, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
          [ing.id, ing.name, ing.group_name, 0, ing.sort_order, now]
        );
      }
      rows = await query(
        'SELECT * FROM ingredients ORDER BY is_custom ASC, sort_order ASC, name ASC'
      );
    }
    return res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/ingredients', async (req, res, next) => {
  try {
    const parsed = ingredientSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ingredient data' });
    }
    const cleanName = parsed.data.name.replace(/\s+/g, ' ').trim();
    const rawGroup = String(parsed.data.group_name || '').trim();
    const groupName = INGREDIENT_GROUP_ORDER.includes(rawGroup) ? rawGroup : (rawGroup || 'Custom');

    const existing = await query('SELECT * FROM ingredients WHERE LOWER(name) = $1 LIMIT 1', [
      cleanName.toLowerCase(),
    ]);
    if (existing.length > 0) {
      return res.json({ success: true, duplicate: true, ingredient: existing[0] });
    }

    const baseId = slugifyIngredientId(cleanName);
    const id = `${baseId}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const [maxRow] = await query('SELECT COALESCE(MAX(sort_order), 150) AS max_sort FROM ingredients');
    const sortOrder = Number(maxRow?.max_sort || 150) + 1;

    await query(
      'INSERT INTO ingredients (id, name, group_name, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, cleanName, groupName, 1, sortOrder, now]
    );
    const [created] = await query('SELECT * FROM ingredients WHERE id = $1', [id]);
    return res.status(201).json({ success: true, ingredient: created });
  } catch (err) {
    next(err);
  }
});

router.delete('/ingredients/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM ingredients WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ingredient not found' });
    }
    if (!Number(rows[0].is_custom)) {
      return res.status(400).json({ error: 'Built-in master ingredients cannot be deleted.' });
    }
    await query('DELETE FROM ingredients WHERE id = $1', [id]);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// MENU CATEGORY TABS CRUD & ORDER
// ============================================================================
router.get('/menu-tabs', async (_req, res, next) => {
  try {
    const [tabs, counts] = await Promise.all([
      getMenuTabs(),
      query('SELECT group_id, COUNT(*) AS count FROM categories GROUP BY group_id'),
    ]);
    const countByGroup = new Map(counts.map((c) => [c.group_id, Number(c.count || 0)]));
    const totalCats = counts.reduce((sum, c) => sum + Number(c.count || 0), 0);
    const enriched = tabs.map((t) => ({
      ...t,
      categoryCount: t.kind === 'all' ? totalCats : (countByGroup.get(t.id) || 0),
    }));
    return res.json({
      tabs: enriched,
      menu_tabs_order: enriched.map((t) => t.id),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/menu-tabs', async (req, res, next) => {
  try {
    const parsed = parseSchemaBody(menuTabCreateSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const { label, description, icon, kind, category_ids } = parsed.data;
    const existingTabs = await getMenuTabs();

    if (existingTabs.some((t) => t.label.trim().toLowerCase() === label.toLowerCase())) {
      return res.status(400).json({ error: `A menu tab named "${label}" already exists.` });
    }
    if (kind === 'all' && existingTabs.some((t) => t.kind === 'all' || t.id === 'all')) {
      return res.status(400).json({ error: 'An "All" menu tab already exists.' });
    }

    const id =
      kind === 'all'
        ? 'all'
        : slugifyMenuTabId(
            label,
            existingTabs.map((t) => t.id)
          );
    const cleanIcon = sanitizeTabIcon(icon, kind === 'all' ? 'grid' : 'utensils');
    const cleanDesc =
      typeof description === 'string' && description.trim()
        ? description.trim()
        : kind === 'all'
          ? 'Shows every visible category across the entire menu.'
          : '';
    const now = new Date().toISOString();

    let nextOrderedIds = existingTabs.map((t) => t.id);
    if (
      kind === 'group' &&
      nextOrderedIds.length > 0 &&
      nextOrderedIds[nextOrderedIds.length - 1] === 'all'
    ) {
      nextOrderedIds.splice(nextOrderedIds.length - 1, 0, id);
    } else {
      nextOrderedIds.push(id);
    }

    const validCatIds =
      kind === 'group' && Array.isArray(category_ids) && category_ids.length > 0
        ? new Set((await query('SELECT id FROM categories')).map((c) => c.id))
        : new Set();

    await withTransaction(async () => {
      await query(
        'INSERT INTO menu_tabs (id, label, description, icon, kind, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [id, label, cleanDesc, cleanIcon, kind, nextOrderedIds.indexOf(id) + 1, now, now]
      );

      for (let i = 0; i < nextOrderedIds.length; i++) {
        await query('UPDATE menu_tabs SET sort_order = $1 WHERE id = $2', [
          i + 1,
          nextOrderedIds[i],
        ]);
      }

      if (kind === 'group' && Array.isArray(category_ids) && category_ids.length > 0) {
        for (const catId of category_ids) {
          if (validCatIds.has(catId)) {
            await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE id = $3', [
              id,
              now,
              catId,
            ]);
          }
        }
      }

      await syncMenuTabsOrderSetting(nextOrderedIds, now);
    });

    clearPublicCache();
    const tabs = await getMenuTabs();
    const createdTab = tabs.find((t) => t.id === id) || null;
    return res.status(201).json({
      success: true,
      tab: createdTab,
      tabs,
      menu_tabs_order: tabs.map((t) => t.id),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/menu-tabs/reorder/batch', async (req, res, next) => {
  try {
    const body = req.body || {};
    let orderIds = null;
    if (Array.isArray(body.order)) {
      orderIds = body.order.map((id) => String(id));
    } else if (Array.isArray(body.items)) {
      orderIds = [...body.items]
        .sort((a, b) => Number(a?.sort_order || 0) - Number(b?.sort_order || 0))
        .map((i) => String(i?.id || ''))
        .filter(Boolean);
    }

    if (!orderIds || orderIds.length === 0) {
      return res.status(400).json({ error: 'Tab order array is required.' });
    }

    const tabs = await applyMenuTabsOrder(orderIds);
    clearPublicCache();
    return res.json({
      success: true,
      tabs,
      menu_tabs_order: tabs.map((t) => t.id),
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

router.post('/menu-tabs/reset', async (_req, res, next) => {
  try {
    const now = new Date().toISOString();
    const allCats = await query('SELECT id, name, group_id FROM categories');

    await withTransaction(async () => {
      await query('DELETE FROM menu_tabs');
      for (let i = 0; i < DEFAULT_MENU_TABS.length; i++) {
        const tab = DEFAULT_MENU_TABS[i];
        await query(
          'INSERT INTO menu_tabs (id, label, description, icon, kind, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            tab.id,
            tab.label,
            tab.description || '',
            tab.icon || 'utensils',
            tab.kind || 'group',
            i + 1,
            now,
            now,
          ]
        );
      }

      const defaultAssignableSet = new Set(ASSIGNABLE_MENU_TABS);
      for (const cat of allCats) {
        if (!defaultAssignableSet.has(cat.group_id)) {
          const fallbackGroup = normalizeCategoryGroupId(
            null,
            cat.name || cat.id,
            ASSIGNABLE_MENU_TABS
          );
          await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE id = $3', [
            fallbackGroup,
            now,
            cat.id,
          ]);
        }
      }

      await syncMenuTabsOrderSetting(DEFAULT_MENU_TABS_ORDER, now);
    });

    clearPublicCache();
    const tabs = await getMenuTabs();
    return res.json({
      success: true,
      tabs,
      menu_tabs_order: tabs.map((t) => t.id),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/menu-tabs/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = parseSchemaBody(menuTabUpdateSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const tabs = await getMenuTabs();
    const existing = tabs.find((t) => t.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Menu tab not found.' });
    }

    const nextLabel = parsed.data.label !== undefined ? parsed.data.label : existing.label;
    if (
      tabs.some(
        (t) => t.id !== id && t.label.trim().toLowerCase() === nextLabel.toLowerCase()
      )
    ) {
      return res.status(400).json({ error: `A menu tab named "${nextLabel}" already exists.` });
    }

    const nextIcon =
      parsed.data.icon !== undefined ? sanitizeTabIcon(parsed.data.icon, existing.icon) : existing.icon;
    const nextDesc =
      parsed.data.description !== undefined
        ? String(parsed.data.description || '').trim()
        : existing.description || '';

    const hasCatSelection = existing.kind !== 'all' && Array.isArray(parsed.data.category_ids);
    const allCats = hasCatSelection ? await query('SELECT id, name, group_id FROM categories') : [];
    const otherGroupIds = hasCatSelection
      ? tabs.filter((t) => t.id !== id && t.kind !== 'all').map((t) => t.id)
      : [];
    const checkedCatSet = hasCatSelection ? new Set(parsed.data.category_ids) : new Set();

    if (hasCatSelection && otherGroupIds.length === 0) {
      const wouldUnassign = allCats.some((c) => c.group_id === id && !checkedCatSet.has(c.id));
      if (wouldUnassign) {
        return res.status(400).json({
          error: 'At least one category tab must keep existing categories. Add another tab before removing categories here.',
        });
      }
    }

    const now = new Date().toISOString();
    await withTransaction(async () => {
      await query(
        'UPDATE menu_tabs SET label = $1, description = $2, icon = $3, updated_at = $4 WHERE id = $5',
        [nextLabel, nextDesc, nextIcon, now, id]
      );

      if (hasCatSelection) {
        for (const cat of allCats) {
          if (checkedCatSet.has(cat.id) && cat.group_id !== id) {
            await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE id = $3', [
              id,
              now,
              cat.id,
            ]);
          } else if (!checkedCatSet.has(cat.id) && cat.group_id === id && otherGroupIds.length > 0) {
            const targetGroup = normalizeCategoryGroupId(null, cat.name || cat.id, otherGroupIds);
            await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE id = $3', [
              targetGroup,
              now,
              cat.id,
            ]);
          }
        }
      }
    });

    clearPublicCache();
    const updatedTabs = await getMenuTabs();
    return res.json({
      success: true,
      tab: updatedTabs.find((t) => t.id === id) || null,
      tabs: updatedTabs,
      menu_tabs_order: updatedTabs.map((t) => t.id),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/menu-tabs/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const tabs = await getMenuTabs();
    const existing = tabs.find((t) => t.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Menu tab not found.' });
    }
    if (tabs.length <= 1) {
      return res.status(400).json({ error: 'At least one menu tab must remain on the menu.' });
    }

    const ownedCats =
      existing.kind === 'all'
        ? []
        : await query('SELECT id, name FROM categories WHERE group_id = $1 ORDER BY sort_order ASC', [
            id,
          ]);
    const otherGroupTabs = tabs.filter((t) => t.id !== id && t.kind !== 'all');
    const reassignToTabId = req.query.reassignToTabId ? String(req.query.reassignToTabId).trim() : '';

    if (ownedCats.length > 0) {
      if (otherGroupTabs.length === 0) {
        return res.status(400).json({
          error:
            'Cannot remove this tab while categories are assigned to it because no other category tab exists. Add another tab first.',
        });
      }
      if (!reassignToTabId || !otherGroupTabs.some((t) => t.id === reassignToTabId)) {
        return res.status(400).json({
          error: `This tab contains ${ownedCats.length} category(ies). Reassign them to another tab before removing.`,
          requiresChoice: true,
          categoryCount: ownedCats.length,
          categoryNames: ownedCats.map((c) => c.name),
        });
      }
    }

    const now = new Date().toISOString();
    const remainingTabs = tabs.filter((t) => t.id !== id);
    await withTransaction(async () => {
      if (ownedCats.length > 0 && reassignToTabId) {
        await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE group_id = $3', [
          reassignToTabId,
          now,
          id,
        ]);
      }
      await query('DELETE FROM menu_tabs WHERE id = $1', [id]);
      for (let i = 0; i < remainingTabs.length; i++) {
        await query('UPDATE menu_tabs SET sort_order = $1, updated_at = $2 WHERE id = $3', [
          i + 1,
          now,
          remainingTabs[i].id,
        ]);
      }
      await syncMenuTabsOrderSetting(
        remainingTabs.map((t) => t.id),
        now
      );
    });

    clearPublicCache();
    const updatedTabs = await getMenuTabs();
    return res.json({
      success: true,
      tabs: updatedTabs,
      menu_tabs_order: updatedTabs.map((t) => t.id),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// CATEGORIES CRUD
// ============================================================================
router.get('/categories', async (req, res, next) => {
  try {
    const [categories, menuTabs] = await Promise.all([
      query('SELECT * FROM categories ORDER BY sort_order ASC'),
      getMenuTabs(),
    ]);
    const assignableIds = getAssignableTabIds(menuTabs);
    return res.json(categories.map((cat) => normalizeCategoryWithTabs(cat, assignableIds)));
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const { name, description, group_id, visible, sort_order, image_url, image_public_id } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    const menuTabs = await getMenuTabs();
    const assignableIds = getAssignableTabIds(menuTabs);
    if (
      group_id !== undefined &&
      group_id !== null &&
      group_id !== '' &&
      !isValidCategoryGroupId(group_id, assignableIds)
    ) {
      return res.status(400).json({ error: 'Invalid category tab group.' });
    }
    const cleanImgUrl = image_url !== undefined && image_url !== null ? String(image_url).trim() : '';
    if (cleanImgUrl && !isSafeMediaUrl(cleanImgUrl)) {
      return res.status(400).json({ error: 'Invalid category image URL protocol.' });
    }

    const resolvedGroupId = normalizeCategoryGroupId(group_id, String(name).trim(), assignableIds);
    let nextSortOrder = Number(sort_order);
    if (sort_order === undefined || sort_order === null || sort_order === '' || Number.isNaN(nextSortOrder)) {
      const [maxRow] = await query('SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM categories');
      nextSortOrder = Number(maxRow?.max_sort || 0) + 1;
    }

    const id = `cat_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO categories (id, name, description, group_id, image_url, image_public_id, visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
      [
        id,
        String(name).trim(),
        description || '',
        resolvedGroupId,
        cleanImgUrl || null,
        cleanImgUrl ? (image_public_id || null) : null,
        visible !== undefined ? (visible ? 1 : 0) : 1,
        nextSortOrder,
        now,
        now,
      ]
    );
    clearPublicCache('menu');

    return res.json({ success: true, id, group_id: resolvedGroupId });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      const nowIso = new Date().toISOString();
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE categories SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('category_custom_order_saved', '1', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [nowIso]
        );
      });
      clearPublicCache('menu');
    }
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const { name, description, group_id, visible, sort_order, image_url, image_public_id } = req.body || {};
    const { id } = req.params;
    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ error: 'Category name cannot be empty' });
    }
    const [menuTabs, existing] = await Promise.all([
      getMenuTabs(),
      query('SELECT * FROM categories WHERE id = $1', [id]),
    ]);
    const assignableIds = getAssignableTabIds(menuTabs);
    if (
      group_id !== undefined &&
      group_id !== null &&
      group_id !== '' &&
      !isValidCategoryGroupId(group_id, assignableIds)
    ) {
      return res.status(400).json({ error: 'Invalid category tab group.' });
    }
    if (existing.length === 0) return res.status(404).json({ error: 'Category not found' });

    const prev = existing[0];
    const nextName = name !== undefined ? String(name).trim() : prev.name;
    const nextGroupId =
      group_id !== undefined && group_id !== null && group_id !== ''
        ? group_id
        : normalizeCategoryGroupId(prev.group_id, nextName, assignableIds);
    let nextImgUrl = prev.image_url || null;
    let nextImgPubId = prev.image_public_id || null;
    if (image_url !== undefined) {
      const cleanImg = image_url ? String(image_url).trim() : '';
      if (cleanImg && !isSafeMediaUrl(cleanImg)) {
        return res.status(400).json({ error: 'Invalid category image URL protocol.' });
      }
      nextImgUrl = cleanImg || null;
      nextImgPubId = cleanImg ? (image_public_id !== undefined ? image_public_id || null : prev.image_public_id || null) : null;
    }

    const now = new Date().toISOString();
    await query(
      'UPDATE categories SET name = $1, description = $2, group_id = $3, image_url = $4, image_public_id = $5, visible = $6, sort_order = $7, updated_at = $8 WHERE id = $9',
      [
        nextName,
        description !== undefined ? description : prev.description,
        nextGroupId,
        nextImgUrl,
        nextImgPubId,
        visible !== undefined ? (visible ? 1 : 0) : prev.visible,
        sort_order !== undefined ? Number(sort_order) : prev.sort_order,
        now,
        id,
      ]
    );

    if (prev.image_public_id && prev.image_public_id !== nextImgPubId) {
      await deleteUnreferencedAssets([prev.image_public_id], 'image');
    }

    clearPublicCache('menu');

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reassignToCategoryId, deleteDishes } = req.query;

    const existingCat = await query('SELECT id, image_public_id FROM categories WHERE id = $1', [id]);
    if (existingCat.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    const prevPubId = existingCat[0].image_public_id;

    const [dishCountRow] = await query(
      'SELECT COUNT(*) as count FROM dishes WHERE category_id = $1 AND deleted_at IS NULL',
      [id]
    );
    const count = Number(dishCountRow?.count ?? 0);

    if (count > 0) {
      if (reassignToCategoryId) {
        const targetId = String(reassignToCategoryId);
        if (targetId === id) {
          return res.status(400).json({ error: 'Cannot reassign dishes to the category being deleted.' });
        }
        const targetRows = await query('SELECT id FROM categories WHERE id = $1', [targetId]);
        if (targetRows.length === 0) {
          return res.status(400).json({ error: 'Reassignment target category not found.' });
        }
      } else if (deleteDishes !== 'true') {
        return res.status(400).json({
          error: `Category contains ${count} dish(es). You must choose to reassign them to another category or delete them too.`,
          requiresChoice: true,
          dishCount: count,
        });
      }
    }

    await withTransaction(async () => {
      if (count > 0) {
        if (reassignToCategoryId) {
          await query(
            'UPDATE dishes SET category_id = $1 WHERE category_id = $2 AND deleted_at IS NULL',
            [String(reassignToCategoryId), id]
          );
        } else if (deleteDishes === 'true') {
          const now = new Date().toISOString();
          await query(
            'UPDATE dishes SET deleted_at = $1 WHERE category_id = $2 AND deleted_at IS NULL',
            [now, id]
          );
        }
      }
      await query('DELETE FROM categories WHERE id = $1', [id]);
    });

    if (prevPubId) {
      await deleteUnreferencedAssets([prevPubId], 'image');
    }
    clearPublicCache('menu');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// DISHES CRUD, VARIANTS, IMAGES & PRICING
// ============================================================================
router.get('/dishes', async (req, res, next) => {
  try {
    const { category, scope, availability, visibility, search, summary } = req.query;
    const isSummary = summary === '1' || summary === 'true';

    const columns = isSummary
      ? 'id, name, category_id, price_type, base_price, special_price, is_available, is_visible, show_image, gravy_type, spice_level, main_ingredient, tags, scope, sort_order'
      : '*';

    let sql = `SELECT ${columns} FROM dishes WHERE deleted_at IS NULL`;
    const params = [];

    if (category) {
      params.push(category);
      sql += ` AND category_id = $${params.length}`;
    }
    if (scope) {
      params.push(scope);
      sql += ` AND scope = $${params.length}`;
    }
    if (availability !== undefined && availability !== '') {
      params.push(availability === '1' || availability === 'true' ? 1 : 0);
      sql += ` AND is_available = $${params.length}`;
    }
    if (visibility !== undefined && visibility !== '') {
      params.push(visibility === '1' || visibility === 'true' ? 1 : 0);
      sql += ` AND is_visible = $${params.length}`;
    }
    if (search) {
      params.push(`%${String(search).toLowerCase().trim()}%`);
      sql += ` AND (LOWER(name) LIKE $${params.length} OR LOWER(description) LIKE $${params.length})`;
    }

    sql += ' ORDER BY sort_order ASC, created_at DESC';

    if (isSummary) {
      const [rows, allImages, settingRows, catRows] = await Promise.all([
        query(sql, params),
        query('SELECT dish_id, url FROM dish_images ORDER BY sort_order ASC'),
        query("SELECT value FROM settings WHERE key = 'dish_custom_order_saved' LIMIT 1"),
        query('SELECT id, sort_order FROM categories ORDER BY sort_order ASC'),
      ]);
      const firstImageByDish = new Map();
      for (const img of allImages) {
        if (!firstImageByDish.has(img.dish_id)) {
          firstImageByDish.set(img.dish_id, img.url);
        }
      }
      for (const dish of rows) {
        const cover = firstImageByDish.get(dish.id);
        dish.images = cover ? [{ url: cover }] : [];
        dish.tags = parseJsonArray(dish.tags, []);
        dish.gravy_type = dish.gravy_type || 'none';
        dish.spice_level = dish.spice_level || 'none';
        dish.main_ingredient = dish.main_ingredient || '';
      }
      if (settingRows?.[0]?.value !== '1') {
        const catOrderMap = new Map(catRows.map((c, i) => [c.id, Number.isFinite(Number(c.sort_order)) ? Number(c.sort_order) : i + 1]));
        rows.sort((a, b) => {
          const oa = catOrderMap.get(a.category_id) ?? 9999;
          const ob = catOrderMap.get(b.category_id) ?? 9999;
          if (oa !== ob) return oa - ob;
          return String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' });
        });
      }
      return res.json(rows);
    }

    const [dishRows, allImages, allVariants, settingRows, catRows] = await Promise.all([
      query(sql, params),
      query('SELECT * FROM dish_images ORDER BY sort_order ASC'),
      query('SELECT * FROM dish_variants ORDER BY sort_order ASC'),
      query("SELECT value FROM settings WHERE key = 'dish_custom_order_saved' LIMIT 1"),
      query('SELECT id, sort_order FROM categories ORDER BY sort_order ASC'),
    ]);

    const mappedDishes = mapDishRelations(dishRows, allImages, allVariants);
    if (settingRows?.[0]?.value !== '1') {
      const catOrderMap = new Map(catRows.map((c, i) => [c.id, Number.isFinite(Number(c.sort_order)) ? Number(c.sort_order) : i + 1]));
      mappedDishes.sort((a, b) => {
        const oa = catOrderMap.get(a.category_id) ?? 9999;
        const ob = catOrderMap.get(b.category_id) ?? 9999;
        if (oa !== ob) return oa - ob;
        return String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' });
      });
    }
    return res.json(mappedDishes);
  } catch (err) {
    next(err);
  }
});

function mapDishRelations(dishes, allImages, allVariants) {
  if (!Array.isArray(dishes) || dishes.length === 0) return [];

  const imageMap = new Map();
  for (const img of allImages) {
    if (!imageMap.has(img.dish_id)) imageMap.set(img.dish_id, []);
    imageMap.get(img.dish_id).push(img);
  }

  const variantMap = new Map();
  for (const v of allVariants) {
    if (!variantMap.has(v.dish_id)) variantMap.set(v.dish_id, []);
    variantMap.get(v.dish_id).push(v);
  }

  for (const dish of dishes) {
    dish.images = imageMap.get(dish.id) || [];
    dish.variants = variantMap.get(dish.id) || [];
    dish.tags = parseJsonArray(dish.tags, []);
    dish.badges = parseJsonArray(dish.badges, []);
    dish.ingredients = parseJsonArray(dish.ingredients, []);
    dish.ingredient_note = dish.ingredient_note || '';
    dish.gravy_type = dish.gravy_type || 'none';
    dish.spice_level = dish.spice_level || 'none';
    dish.main_ingredient = dish.main_ingredient || '';
  }
  return dishes;
}

async function attachDishRelations(dishes) {
  if (!Array.isArray(dishes) || dishes.length === 0) return [];
  const [allImages, allVariants] = await Promise.all([
    query('SELECT * FROM dish_images ORDER BY sort_order ASC'),
    query('SELECT * FROM dish_variants ORDER BY sort_order ASC'),
  ]);
  return mapDishRelations(dishes, allImages, allVariants);
}

router.get('/dishes/trash', async (_req, res, next) => {
  try {
    const trashed = await query(
      'SELECT * FROM dishes WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC'
    );
    return res.json(await attachDishRelations(trashed));
  } catch (err) {
    next(err);
  }
});

router.post('/dishes/:id/restore', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM dishes WHERE id = $1 AND deleted_at IS NOT NULL', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Deleted dish not found in trash' });
    }
    const dish = rows[0];
    let targetCategoryId = req.body?.category_id || dish.category_id;
    const catCheck = await query('SELECT id FROM categories WHERE id = $1', [targetCategoryId]);
    if (catCheck.length === 0) {
      const fallbackCat = await query('SELECT id FROM categories ORDER BY sort_order ASC LIMIT 1');
      if (fallbackCat.length === 0) {
        return res.status(400).json({ error: 'Please create a category before restoring this dish.' });
      }
      targetCategoryId = fallbackCat[0].id;
    }

    await query('UPDATE dishes SET deleted_at = NULL, category_id = $1, updated_at = $2 WHERE id = $3', [
      targetCategoryId,
      new Date().toISOString(),
      id,
    ]);
    clearPublicCache('menu');
    return res.json({ success: true, category_id: targetCategoryId });
  } catch (err) {
    next(err);
  }
});

router.delete('/dishes/:id/permanent', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT id FROM dishes WHERE id = $1 AND deleted_at IS NOT NULL', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Dish not found in trash' });
    }
    const images = await query('SELECT public_id FROM dish_images WHERE dish_id = $1', [id]);
    const imagePublicIds = images.map((img) => img.public_id).filter(Boolean);
    await withTransaction(async () => {
      await query('DELETE FROM dish_images WHERE dish_id = $1', [id]);
      await query('DELETE FROM dish_variants WHERE dish_id = $1', [id]);
      await query('DELETE FROM dishes WHERE id = $1', [id]);
    });
    await deleteUnreferencedAssets(imagePublicIds, 'image');
    clearPublicCache('menu');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/dishes/import', async (req, res) => {
  try {
    const { rows = [], skipDuplicates = true } = req.body || {};
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'No CSV rows provided for import.' });
    }
    if (rows.length > 500) {
      return res.status(400).json({ error: 'Maximum 500 dishes can be imported per batch.' });
    }

    const { markup, rounding } = await getPricingSettings();
    const [existingCats, existingDishes, activeMenuTabs] = await Promise.all([
      query('SELECT * FROM categories ORDER BY sort_order ASC'),
      query('SELECT name, category_id FROM dishes WHERE deleted_at IS NULL'),
      getMenuTabs(),
    ]);
    const assignableIds = getAssignableTabIds(activeMenuTabs);

    const catByName = new Map(existingCats.map((c) => [String(c.name || '').trim().toLowerCase(), c.id]));
    const catById = new Set(existingCats.map((c) => c.id));
    const existingKeySet = new Set(
      existingDishes.map((d) => `${String(d.name || '').trim().toLowerCase()}::${d.category_id}`)
    );

    const now = new Date().toISOString();
    let createdCount = 0;
    let skippedCount = 0;
    const errors = [];

    await withTransaction(async () => {
      for (let i = 0; i < rows.length; i++) {
        const raw = rows[i] || {};
        const name = String(raw.name || '').trim();
        const catRaw = String(raw.category || raw.category_id || '').trim();
        const basePrice = Number(raw.base_price);

        if (!name || !catRaw || !Number.isFinite(basePrice) || basePrice <= 0) {
          errors.push(`Row ${i + 1}: Name, category, and valid price (>0) are required.`);
          continue;
        }

        let categoryId = catById.has(catRaw) ? catRaw : catByName.get(catRaw.toLowerCase());
        if (!categoryId) {
          categoryId = `cat_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
          const inferredGroup = normalizeCategoryGroupId(raw.group_id, catRaw, assignableIds);
          await query(
            'INSERT INTO categories (id, name, description, group_id, visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [categoryId, catRaw, '', inferredGroup, 1, existingCats.length + catByName.size + 1, now, now]
          );
          catByName.set(catRaw.toLowerCase(), categoryId);
          catById.add(categoryId);
        }

        const dedupeKey = `${name.toLowerCase()}::${categoryId}`;
        if (existingKeySet.has(dedupeKey)) {
          if (skipDuplicates) {
            skippedCount++;
            continue;
          }
        }
        existingKeySet.add(dedupeKey);

        const scope = ['both', 'special_only'].includes(String(raw.scope || '').trim())
          ? String(raw.scope).trim()
          : 'both';
        const hasOverride =
          raw.special_price_override !== null &&
          raw.special_price_override !== undefined &&
          raw.special_price_override !== '' &&
          Number.isFinite(Number(raw.special_price_override));
        const specialPrice =
          scope === 'special_only'
            ? basePrice
            : hasOverride
            ? Number(raw.special_price_override)
            : calculateSpecialPrice(basePrice, markup, rounding);

        const orderUrl = raw.order_url && isSafeActionUrl(String(raw.order_url).trim())
          ? String(raw.order_url).trim()
          : null;
        const videoUrl = raw.video_url && isSafeMediaUrl(String(raw.video_url).trim())
          ? String(raw.video_url).trim()
          : null;

        const csvTagSync = normalizeDishTagsAndSpice(raw.tags, raw.spice_level, { syncSpicyFromSpice: true });
        const csvGravy = normalizeGravyType(raw.gravy_type);
        const csvMainIng = normalizeMainIngredient(raw.main_ingredient);
        const badges = Array.isArray(raw.badges)
          ? raw.badges
          : String(raw.badges || '')
              .split(/[;|]/)
              .map((b) => b.trim())
              .filter(Boolean);

        const dishId = `dish_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        await query(
          `INSERT INTO dishes (
            id, name, description, category_id, serving_note, gravy_type, main_ingredient, price_type, base_price, special_price,
            special_price_override, tags, spice_level, badges, is_available, is_visible, scope,
            order_url, video_url, sort_order, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)`,
          [
            dishId,
            name,
            String(raw.description || '').trim(),
            categoryId,
            String(raw.serving_note || '').trim(),
            csvGravy,
            csvMainIng,
            'single',
            basePrice,
            specialPrice,
            hasOverride ? Number(raw.special_price_override) : null,
            JSON.stringify(csvTagSync.tags),
            csvTagSync.spice_level,
            JSON.stringify(badges),
            raw.is_available === 0 || raw.is_available === '0' || raw.is_available === false ? 0 : 1,
            raw.is_visible === 0 || raw.is_visible === '0' || raw.is_visible === false ? 0 : 1,
            scope,
            orderUrl,
            videoUrl,
            existingDishes.length + createdCount + 1,
            now,
            now,
          ]
        );
        createdCount++;
      }
    });

    clearPublicCache('menu');
    return res.json({
      success: true,
      created: createdCount,
      skipped: skippedCount,
      errors,
    });
  } catch (err) {
    console.error('[Admin] CSV dish import error:', err);
    return res.status(500).json({ error: 'Failed to import CSV dishes' });
  }
});

router.post('/dishes', async (req, res) => {
  try {
    const {
      name,
      description,
      category_id,
      serving_note,
      ingredient_note = '',
      ingredients = [],
      gravy_type = 'none',
      main_ingredient = '',
      price_type = 'single',
      base_price,
      special_price_override,
      variants = [],
      images = [],
      tags = [],
      spice_level = 'none',
      badges = [],
      is_available = 1,
      is_visible = 1,
      show_image = 0,
      scope = 'both',
      order_url = '',
      video_url = '',
      sort_order,
    } = req.body || {};

    const cleanOrderUrl = String(order_url || '').trim();
    const cleanVideoUrl = String(video_url || '').trim();
    if (cleanOrderUrl && !isSafeActionUrl(cleanOrderUrl)) {
      return res.status(400).json({ error: 'Invalid dish order link URL protocol.' });
    }
    if (cleanVideoUrl && !isSafeMediaUrl(cleanVideoUrl)) {
      return res.status(400).json({ error: 'Invalid dish video URL protocol.' });
    }

    if (!name || !String(name).trim()) return res.status(400).json({ error: 'Dish name is required' });
    if (!category_id) return res.status(400).json({ error: 'Category is required' });

    const catExists = await query('SELECT id FROM categories WHERE id = $1', [category_id]);
    if (catExists.length === 0) {
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }

    if (price_type === 'single') {
      const numPrice = Number(base_price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ error: 'Dish price must be a valid positive number' });
      }
    } else if (price_type === 'variants') {
      if (!Array.isArray(variants) || variants.length === 0) {
        return res.status(400).json({ error: 'Variants list is required for variant pricing' });
      }
      for (const v of variants) {
        if (!v.label || !String(v.label).trim()) {
          return res.status(400).json({ error: 'Each variant must have a label' });
        }
        const numVarPrice = Number(v.base_price);
        if (Number.isNaN(numVarPrice) || numVarPrice <= 0) {
          return res.status(400).json({
            error: `Variant price for "${v.label || 'Variant'}" must be a valid positive number`,
          });
        }
      }
    } else {
      return res.status(400).json({ error: 'Invalid price_type. Use "single" or "variants".' });
    }

    if (Array.isArray(images)) {
      for (const img of images.slice(0, 5)) {
        if (!img?.url || !isSafeMediaUrl(img.url)) {
          return res.status(400).json({ error: 'Invalid dish image URL protocol.' });
        }
      }
    }

    const { markup, rounding } = await getPricingSettings();
    const id = `dish_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const hasDishOverride =
      special_price_override !== null &&
      special_price_override !== undefined &&
      special_price_override !== '';

    let specialPrice = null;
    if (scope === 'special_only') {
      specialPrice = Number(base_price) || 0;
    } else if (hasDishOverride) {
      specialPrice = Number(special_price_override);
    } else {
      specialPrice = calculateSpecialPrice(base_price, markup, rounding);
    }

    const cleanedIngredients = normalizeIngredientList(ingredients);
    const cleanedIngredientNote = String(ingredient_note || '').trim().slice(0, 500);
    const cleanedGravyType = normalizeGravyType(gravy_type);
    const cleanedMainIngredient = normalizeMainIngredient(main_ingredient);
    const { tags: cleanedTags, spice_level: cleanedSpiceLevel } = normalizeDishTagsAndSpice(
      tags,
      spice_level,
      { syncSpicyFromSpice: true }
    );

    let nextDishSortOrder = Number(sort_order);
    if (sort_order === undefined || sort_order === null || sort_order === '' || Number.isNaN(nextDishSortOrder)) {
      const [maxDishRow] = await query(
        'SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM dishes WHERE category_id = $1 AND deleted_at IS NULL',
        [category_id]
      );
      nextDishSortOrder = Number(maxDishRow?.max_sort || 0) + 1;
    }

    await withTransaction(async () => {
      await query(
        `INSERT INTO dishes (
          id, name, description, category_id, serving_note, ingredient_note, ingredients, gravy_type, main_ingredient, price_type, base_price, special_price,
          special_price_override, tags, spice_level, badges, is_available, is_visible, show_image, scope,
          order_url, video_url, sort_order, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)`,
        [
          id,
          String(name).trim(),
          description || '',
          category_id,
          serving_note || '',
          cleanedIngredientNote,
          JSON.stringify(cleanedIngredients),
          cleanedGravyType,
          cleanedMainIngredient,
          price_type,
          Number(base_price) || 0,
          specialPrice,
          hasDishOverride ? Number(special_price_override) : null,
          JSON.stringify(cleanedTags),
          cleanedSpiceLevel,
          JSON.stringify(badges),
          is_available ? 1 : 0,
          is_visible ? 1 : 0,
          show_image ? 1 : 0,
          scope,
          cleanOrderUrl || null,
          cleanVideoUrl || null,
          nextDishSortOrder,
          now,
          now,
        ]
      );

      if (price_type === 'variants' && Array.isArray(variants)) {
        for (let vIdx = 0; vIdx < variants.length; vIdx++) {
          const v = variants[vIdx];
          const vId = `${id}_var_${vIdx}`;
          const hasVarOverride =
            v.special_price_override !== null &&
            v.special_price_override !== undefined &&
            v.special_price_override !== '';
          let vSpecial = null;
          if (scope === 'special_only') {
            vSpecial = Number(v.base_price) || 0;
          } else if (hasVarOverride) {
            vSpecial = Number(v.special_price_override);
          } else {
            vSpecial = calculateSpecialPrice(v.base_price, markup, rounding);
          }

          await query(
            'INSERT INTO dish_variants (id, dish_id, label, base_price, special_price, special_price_override, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [
              vId,
              id,
              String(v.label).trim(),
              Number(v.base_price) || 0,
              vSpecial,
              hasVarOverride ? Number(v.special_price_override) : null,
              vIdx,
              now,
            ]
          );
        }
      }

      if (Array.isArray(images)) {
        const limitedImages = images.slice(0, 5);
        for (let imgIdx = 0; imgIdx < limitedImages.length; imgIdx++) {
          const img = limitedImages[imgIdx];
          const imgId = `${id}_img_${imgIdx}`;
          await query(
            'INSERT INTO dish_images (id, dish_id, public_id, url, width, height, sort_order, is_cover, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [
              imgId,
              id,
              img.public_id || null,
              img.url.trim(),
              img.width || 800,
              img.height || 600,
              imgIdx,
              imgIdx === 0 ? 1 : 0,
              now,
            ]
          );
        }
      }
    });

    clearPublicCache('menu');
    syncCustomMasterTags(cleanedTags).catch((e) => console.warn('[Admin] Tag sync note:', e.message));
    return res.json({ success: true, id });
  } catch (err) {
    console.error('[Admin] Error creating dish:', err);
    return res.status(500).json({ error: 'Failed to create dish' });
  }
});

router.put('/dishes/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      const nowIso = new Date().toISOString();
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE dishes SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('dish_custom_order_saved', '1', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [nowIso]
        );
      });
      clearPublicCache('menu');
    }
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/dishes/bulk', async (req, res, next) => {
  try {
    const { action, dishIds, value } = req.body || {};
    if (!Array.isArray(dishIds) || dishIds.length === 0) {
      return res.status(400).json({ error: 'No dishes selected' });
    }
    const allowedActions = ['set_available', 'set_visible', 'set_show_image', 'move_category', 'delete'];
    if (!allowedActions.includes(action)) {
      return res.status(400).json({ error: 'Unsupported bulk action' });
    }

    if (action === 'move_category') {
      if (!value) {
        return res.status(400).json({ error: 'Target category is required.' });
      }
      const catRows = await query('SELECT id FROM categories WHERE id = $1', [value]);
      if (catRows.length === 0) {
        return res.status(400).json({ error: 'Target category not found.' });
      }
    }

    const now = new Date().toISOString();
    await withTransaction(async () => {
      if (action === 'set_available') {
        for (const dId of dishIds) {
          await query('UPDATE dishes SET is_available = $1, updated_at = $2 WHERE id = $3', [
            value ? 1 : 0,
            now,
            dId,
          ]);
        }
      } else if (action === 'set_visible') {
        for (const dId of dishIds) {
          await query('UPDATE dishes SET is_visible = $1, updated_at = $2 WHERE id = $3', [
            value ? 1 : 0,
            now,
            dId,
          ]);
        }
      } else if (action === 'set_show_image') {
        for (const dId of dishIds) {
          await query('UPDATE dishes SET show_image = $1, updated_at = $2 WHERE id = $3', [
            value ? 1 : 0,
            now,
            dId,
          ]);
        }
      } else if (action === 'move_category') {
        for (const dId of dishIds) {
          await query('UPDATE dishes SET category_id = $1, updated_at = $2 WHERE id = $3', [
            value,
            now,
            dId,
          ]);
        }
      } else if (action === 'delete') {
        for (const dId of dishIds) {
          await query('UPDATE dishes SET deleted_at = $1 WHERE id = $2', [now, dId]);
        }
      }
    });

    clearPublicCache('menu');
    return res.json({ success: true, affected: dishIds.length });
  } catch (err) {
    next(err);
  }
});

router.put('/dishes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existingRows = await query('SELECT * FROM dishes WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (existingRows.length === 0) return res.status(404).json({ error: 'Dish not found' });
    const existing = existingRows[0];

    const body = req.body || {};
    const name = body.name !== undefined ? body.name : existing.name;
    const description = body.description !== undefined ? body.description : existing.description || '';
    const category_id = body.category_id !== undefined ? body.category_id : existing.category_id;
    const serving_note =
      body.serving_note !== undefined ? body.serving_note : existing.serving_note || '';
    const ingredient_note =
      body.ingredient_note !== undefined
        ? String(body.ingredient_note || '').trim().slice(0, 500)
        : existing.ingredient_note || '';
    const ingredients =
      body.ingredients !== undefined
        ? normalizeIngredientList(body.ingredients)
        : parseJsonArray(existing.ingredients, []);
    const gravy_type =
      body.gravy_type !== undefined
        ? normalizeGravyType(body.gravy_type)
        : normalizeGravyType(existing.gravy_type);
    const main_ingredient =
      body.main_ingredient !== undefined
        ? normalizeMainIngredient(body.main_ingredient)
        : normalizeMainIngredient(existing.main_ingredient);
    const price_type = body.price_type !== undefined ? body.price_type : existing.price_type;
    const base_price = body.base_price !== undefined ? body.base_price : existing.base_price;
    const special_price_override =
      body.special_price_override !== undefined
        ? body.special_price_override
        : existing.special_price_override;
    const rawTagsInput =
      body.tags !== undefined
        ? body.tags
        : parseJsonArray(existing.tags, []);
    const rawSpiceInput =
      body.spice_level !== undefined ? body.spice_level : existing.spice_level || 'none';
    const shouldSyncTagsAndSpice = body.tags !== undefined || body.spice_level !== undefined;
    const { tags, spice_level } = shouldSyncTagsAndSpice
      ? normalizeDishTagsAndSpice(rawTagsInput, rawSpiceInput, {
          syncSpicyFromSpice: body.tags === undefined,
        })
      : { tags: rawTagsInput, spice_level: rawSpiceInput };
    const badges =
      body.badges !== undefined
        ? body.badges
        : parseJsonArray(existing.badges, []);
    const is_available =
      body.is_available !== undefined ? (body.is_available ? 1 : 0) : existing.is_available;
    const is_visible =
      body.is_visible !== undefined ? (body.is_visible ? 1 : 0) : existing.is_visible;
    const show_image =
      body.show_image !== undefined ? (body.show_image ? 1 : 0) : Number(existing.show_image || 0);
    const scope = body.scope !== undefined ? body.scope : existing.scope;
    const cleanOrderUrl =
      body.order_url !== undefined ? String(body.order_url || '').trim() : String(existing.order_url || '').trim();
    const cleanVideoUrl =
      body.video_url !== undefined ? String(body.video_url || '').trim() : String(existing.video_url || '').trim();
    if (cleanOrderUrl && !isSafeActionUrl(cleanOrderUrl)) {
      return res.status(400).json({ error: 'Invalid dish order link URL protocol.' });
    }
    if (cleanVideoUrl && !isSafeMediaUrl(cleanVideoUrl)) {
      return res.status(400).json({ error: 'Invalid dish video URL protocol.' });
    }
    const sort_order = body.sort_order !== undefined ? body.sort_order : existing.sort_order;

    if (!name || !String(name).trim()) return res.status(400).json({ error: 'Dish name cannot be empty' });
    if (!category_id) return res.status(400).json({ error: 'Category cannot be empty' });
    const categoryExists = await query('SELECT id FROM categories WHERE id = $1', [category_id]);
    if (categoryExists.length === 0) {
      return res.status(400).json({ error: 'Selected category does not exist' });
    }

    if (price_type === 'single') {
      const numPrice = Number(base_price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ error: 'Dish price must be a valid positive number' });
      }
    } else if (price_type === 'variants' && Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (!v.label || !String(v.label).trim()) {
          return res.status(400).json({ error: 'Each variant must have a label' });
        }
        const numVarPrice = Number(v.base_price);
        if (Number.isNaN(numVarPrice) || numVarPrice <= 0) {
          return res.status(400).json({
            error: `Variant price for "${v.label || 'Variant'}" must be a valid positive number`,
          });
        }
      }
    }

    if (Array.isArray(body.images)) {
      for (const img of body.images.slice(0, 5)) {
        if (!img?.url || !isSafeMediaUrl(img.url)) {
          return res.status(400).json({ error: 'Invalid dish image URL protocol.' });
        }
      }
    }

    const { markup, rounding } = await getPricingSettings();
    const now = new Date().toISOString();

    const hasDishOverride =
      special_price_override !== null &&
      special_price_override !== undefined &&
      special_price_override !== '';

    let specialPrice = null;
    if (scope === 'special_only') {
      specialPrice = Number(base_price) || 0;
    } else if (hasDishOverride) {
      specialPrice = Number(special_price_override);
    } else {
      specialPrice = calculateSpecialPrice(base_price, markup, rounding);
    }

    const cloudinaryIdsToDelete = [];

    await withTransaction(async () => {
      await query(
        `UPDATE dishes SET
          name = $1, description = $2, category_id = $3, serving_note = $4, ingredient_note = $5, ingredients = $6, gravy_type = $7, main_ingredient = $8, price_type = $9,
          base_price = $10, special_price = $11, special_price_override = $12, tags = $13,
          spice_level = $14, badges = $15, is_available = $16, is_visible = $17, show_image = $18, scope = $19,
          order_url = $20, video_url = $21, sort_order = $22, updated_at = $23
        WHERE id = $24`,
        [
          String(name).trim(),
          description || '',
          category_id,
          serving_note || '',
          ingredient_note,
          JSON.stringify(ingredients),
          gravy_type,
          main_ingredient,
          price_type,
          Number(base_price) || 0,
          specialPrice,
          hasDishOverride ? Number(special_price_override) : null,
          JSON.stringify(tags),
          spice_level,
          JSON.stringify(badges),
          is_available,
          is_visible,
          show_image,
          scope,
          cleanOrderUrl || null,
          cleanVideoUrl || null,
          sort_order,
          now,
          id,
        ]
      );
      if (body.tags !== undefined) {
        await syncCustomMasterTags(tags);
      }

      if (body.variants !== undefined) {
        await query('DELETE FROM dish_variants WHERE dish_id = $1', [id]);
        if (price_type === 'variants' && Array.isArray(body.variants)) {
          for (let vIdx = 0; vIdx < body.variants.length; vIdx++) {
            const v = body.variants[vIdx];
            const vId = `${id}_var_${vIdx}_${Date.now()}`;
            const hasVarOverride =
              v.special_price_override !== null &&
              v.special_price_override !== undefined &&
              v.special_price_override !== '';
            let vSpecial = null;
            if (scope === 'special_only') {
              vSpecial = Number(v.base_price) || 0;
            } else if (hasVarOverride) {
              vSpecial = Number(v.special_price_override);
            } else {
              vSpecial = calculateSpecialPrice(v.base_price, markup, rounding);
            }

            await query(
              'INSERT INTO dish_variants (id, dish_id, label, base_price, special_price, special_price_override, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                vId,
                id,
                String(v.label).trim(),
                Number(v.base_price) || 0,
                vSpecial,
                hasVarOverride ? Number(v.special_price_override) : null,
                vIdx,
                now,
              ]
            );
          }
        }
      }

      if (body.images !== undefined) {
        const existingImages = await query('SELECT public_id FROM dish_images WHERE dish_id = $1', [id]);
        const incomingPublicIds = new Set(
          (body.images || []).map((img) => img.public_id).filter(Boolean)
        );
        for (const oldImg of existingImages) {
          if (oldImg.public_id && !incomingPublicIds.has(oldImg.public_id)) {
            cloudinaryIdsToDelete.push(oldImg.public_id);
          }
        }

        await query('DELETE FROM dish_images WHERE dish_id = $1', [id]);
        if (Array.isArray(body.images)) {
          const limitedImages = body.images.slice(0, 5);
          for (let imgIdx = 0; imgIdx < limitedImages.length; imgIdx++) {
            const img = limitedImages[imgIdx];
            const imgId = `${id}_img_${imgIdx}_${Date.now()}`;
            await query(
              'INSERT INTO dish_images (id, dish_id, public_id, url, width, height, sort_order, is_cover, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
              [
                imgId,
                id,
                img.public_id || null,
                img.url.trim(),
                img.width || 800,
                img.height || 600,
                imgIdx,
                imgIdx === 0 ? 1 : 0,
                now,
              ]
            );
          }
        }
      }
    });

    await deleteUnreferencedAssets(cloudinaryIdsToDelete, 'image');

    clearPublicCache('menu');
    return res.json({ success: true });
  } catch (err) {
    console.error('[Admin] Error updating dish:', err);
    return res.status(500).json({ error: 'Failed to update dish' });
  }
});

router.delete('/dishes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT id FROM dishes WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Dish not found' });
    }

    const now = new Date().toISOString();
    await query('UPDATE dishes SET deleted_at = $1 WHERE id = $2', [now, id]);
    clearPublicCache('menu');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/dishes/:id/duplicate', async (req, res, next) => {
  try {
    const { id } = req.params;
    const dishes = await query('SELECT * FROM dishes WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (dishes.length === 0) return res.status(404).json({ error: 'Dish not found' });

    const original = dishes[0];
    const newId = `dish_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    await withTransaction(async () => {
      await query(
        `INSERT INTO dishes (
          id, name, description, category_id, serving_note, ingredient_note, ingredients, gravy_type, main_ingredient, price_type, base_price, special_price,
          special_price_override, tags, spice_level, badges, is_available, is_visible, show_image, scope,
          order_url, video_url, sort_order, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)`,
        [
          newId,
          `${original.name} (Copy)`,
          original.description,
          original.category_id,
          original.serving_note,
          original.ingredient_note || '',
          original.ingredients || '[]',
          original.gravy_type || 'none',
          original.main_ingredient || '',
          original.price_type,
          original.base_price,
          original.special_price,
          original.special_price_override,
          original.tags,
          original.spice_level,
          original.badges,
          original.is_available,
          original.is_visible,
          Number(original.show_image || 0),
          original.scope,
          original.order_url || null,
          original.video_url || null,
          (original.sort_order || 0) + 1,
          now,
          now,
        ]
      );

      const variants = await query('SELECT * FROM dish_variants WHERE dish_id = $1', [id]);
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        await query(
          'INSERT INTO dish_variants (id, dish_id, label, base_price, special_price, special_price_override, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            `${newId}_var_${i}`,
            newId,
            v.label,
            v.base_price,
            v.special_price,
            v.special_price_override,
            v.sort_order,
            now,
          ]
        );
      }

      const images = await query('SELECT * FROM dish_images WHERE dish_id = $1', [id]);
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        await query(
          'INSERT INTO dish_images (id, dish_id, public_id, url, width, height, sort_order, is_cover, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [
            `${newId}_img_${i}`,
            newId,
            img.public_id,
            img.url,
            img.width,
            img.height,
            img.sort_order,
            img.is_cover,
            now,
          ]
        );
      }
    });

    clearPublicCache('menu');
    return res.json({ success: true, newId });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// MENUS (Main & Special: Video, Titles, Posters)
// ============================================================================
router.get('/menus', async (req, res, next) => {
  try {
    const menus = await query('SELECT * FROM menus ORDER BY id ASC');
    return res.json(menus);
  } catch (err) {
    next(err);
  }
});

router.put('/menus/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, subtitle, video_url, video_public_id, poster_url, poster_public_id } =
      req.body || {};

    const existing = await query('SELECT * FROM menus WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Menu not found' });
    }
    const old = existing[0];

    if (video_url && !isSafeMediaUrl(video_url)) {
      return res.status(400).json({ error: 'Invalid video URL protocol.' });
    }
    if (poster_url && !isSafeMediaUrl(poster_url)) {
      return res.status(400).json({ error: 'Invalid poster URL protocol.' });
    }

    const removedVideoId = old.video_public_id && old.video_public_id !== video_public_id ? old.video_public_id : null;
    const removedPosterId = old.poster_public_id && old.poster_public_id !== poster_public_id ? old.poster_public_id : null;

    const now = new Date().toISOString();
    await query(
      `UPDATE menus SET
        title = $1, subtitle = $2, video_url = $3, video_public_id = $4,
        poster_url = $5, poster_public_id = $6, updated_at = $7
      WHERE id = $8`,
      [
        title !== undefined ? title : old.title,
        subtitle !== undefined ? subtitle : old.subtitle,
        video_url !== undefined ? video_url || null : old.video_url,
        video_public_id !== undefined ? video_public_id || null : old.video_public_id,
        poster_url !== undefined ? poster_url || null : old.poster_url,
        poster_public_id !== undefined ? poster_public_id || null : old.poster_public_id,
        now,
        id,
      ]
    );
    if (removedVideoId) await deleteUnreferencedAssets([removedVideoId], 'video');
    if (removedPosterId) await deleteUnreferencedAssets([removedPosterId], 'image');
    clearPublicCache('menu');

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// CUSTOMIZABLE MENU ACTION BUTTONS
// ============================================================================
router.get('/menu-buttons', async (req, res, next) => {
  try {
    const buttons = await query('SELECT * FROM menu_buttons ORDER BY sort_order ASC, created_at ASC');
    return res.json(buttons);
  } catch (err) {
    next(err);
  }
});

router.post('/menu-buttons', async (req, res, next) => {
  try {
    const {
      type = 'custom',
      label,
      url = '',
      phone = '',
      bg_color = '#3A2118',
      hover_color = '#F58220',
      is_enabled = 1,
    } = req.body || {};

    if (!label || !String(label).trim()) {
      return res.status(400).json({ error: 'Button label is required.' });
    }
    if (!isSafeActionUrl(url)) {
      return res.status(400).json({ error: 'Invalid button URL scheme.' });
    }
    const safeBgColor = isSafeHexColor(bg_color) ? bg_color.trim() : '#3A2118';
    const safeHoverColor = isSafeHexColor(hover_color) ? hover_color.trim() : '#F58220';

    const id = `btn_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date().toISOString();
    const [maxOrder] = await query('SELECT MAX(sort_order) AS max_o FROM menu_buttons');
    const sort_order = Number(maxOrder?.max_o ?? 0) + 1;

    await query(
      'INSERT INTO menu_buttons (id, type, label, url, phone, bg_color, hover_color, is_enabled, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
      [
        id,
        type,
        String(label).trim(),
        String(url || '').trim(),
        String(phone || '').trim(),
        safeBgColor,
        safeHoverColor,
        is_enabled ? 1 : 0,
        sort_order,
        now,
        now,
      ]
    );

    clearPublicCache();
    const [created] = await query('SELECT * FROM menu_buttons WHERE id = $1', [id]);
    return res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/menu-buttons/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE menu_buttons SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
      });
      clearPublicCache();
    }
    const buttons = await query('SELECT * FROM menu_buttons ORDER BY sort_order ASC');
    return res.json({ success: true, buttons });
  } catch (err) {
    next(err);
  }
});

router.put('/menu-buttons/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, label, url, phone, bg_color, hover_color, is_enabled, sort_order } =
      req.body || {};
    const now = new Date().toISOString();

    const [existing] = await query('SELECT * FROM menu_buttons WHERE id = $1', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Menu button not found.' });
    }
    if (url !== undefined && !isSafeActionUrl(url)) {
      return res.status(400).json({ error: 'Invalid button URL scheme.' });
    }

    const updated = {
      type: type !== undefined ? type : existing.type,
      label: label !== undefined ? String(label).trim() : existing.label,
      url: url !== undefined ? String(url).trim() : existing.url,
      phone: phone !== undefined ? String(phone).trim() : existing.phone,
      bg_color:
        bg_color !== undefined && isSafeHexColor(bg_color) ? bg_color.trim() : existing.bg_color,
      hover_color:
        hover_color !== undefined && isSafeHexColor(hover_color)
          ? hover_color.trim()
          : existing.hover_color,
      is_enabled: is_enabled !== undefined ? (is_enabled ? 1 : 0) : existing.is_enabled,
      sort_order: sort_order !== undefined ? Number(sort_order) : existing.sort_order,
    };

    if (!updated.label) {
      return res.status(400).json({ error: 'Button label cannot be empty.' });
    }

    await query(
      'UPDATE menu_buttons SET type = $1, label = $2, url = $3, phone = $4, bg_color = $5, hover_color = $6, is_enabled = $7, sort_order = $8, updated_at = $9 WHERE id = $10',
      [
        updated.type,
        updated.label,
        updated.url,
        updated.phone,
        updated.bg_color,
        updated.hover_color,
        updated.is_enabled,
        updated.sort_order,
        now,
        id,
      ]
    );

    clearPublicCache();
    const [saved] = await query('SELECT * FROM menu_buttons WHERE id = $1', [id]);
    return res.json(saved);
  } catch (err) {
    next(err);
  }
});

router.delete('/menu-buttons/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT id FROM menu_buttons WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Menu button not found.' });
    }
    await query('DELETE FROM menu_buttons WHERE id = $1', [id]);
    clearPublicCache();
    return res.json({ success: true, message: 'Button deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
