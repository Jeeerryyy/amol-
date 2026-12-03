import express from 'express';
import crypto from 'crypto';
import { query, withTransaction } from '../../db/connection.js';
import { cloudinaryService } from '../../services/cloudinaryService.js';
import {
  calculateSpecialPrice,
  getPricingSettings,
} from '../../services/pricingService.js';
import { clearPublicCache } from '../publicRoutes.js';
import { isSafeActionUrl, isSafeHexColor, isSafeMediaUrl } from './shared.js';

const router = express.Router();

// ============================================================================
// CATEGORIES CRUD
// ============================================================================
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await query('SELECT * FROM categories ORDER BY sort_order ASC');
    return res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const { name, description, visible, sort_order } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const id = `cat_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO categories (id, name, description, visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [
        id,
        String(name).trim(),
        description || '',
        visible !== undefined ? (visible ? 1 : 0) : 1,
        Number(sort_order) || 0,
        now,
        now,
      ]
    );
    clearPublicCache('menu');

    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE categories SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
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
    const { name, description, visible, sort_order } = req.body || {};
    const { id } = req.params;
    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ error: 'Category name cannot be empty' });
    }
    const existing = await query('SELECT * FROM categories WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Category not found' });

    const now = new Date().toISOString();
    const prev = existing[0];
    await query(
      'UPDATE categories SET name = $1, description = $2, visible = $3, sort_order = $4, updated_at = $5 WHERE id = $6',
      [
        name !== undefined ? String(name).trim() : prev.name,
        description !== undefined ? description : prev.description,
        visible !== undefined ? (visible ? 1 : 0) : prev.visible,
        sort_order !== undefined ? Number(sort_order) : prev.sort_order,
        now,
        id,
      ]
    );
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

    const existingCat = await query('SELECT id FROM categories WHERE id = $1', [id]);
    if (existingCat.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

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
          await query('UPDATE dishes SET category_id = $1 WHERE category_id = $2', [
            String(reassignToCategoryId),
            id,
          ]);
        } else if (deleteDishes === 'true') {
          const now = new Date().toISOString();
          await query('UPDATE dishes SET deleted_at = $1 WHERE category_id = $2', [now, id]);
        }
      }
      await query('DELETE FROM categories WHERE id = $1', [id]);
    });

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
    const { category, scope, availability, visibility, search } = req.query;

    let sql = 'SELECT * FROM dishes WHERE deleted_at IS NULL';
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

    const [dishes, allImages, allVariants] = await Promise.all([
      query(sql, params),
      query('SELECT * FROM dish_images ORDER BY sort_order ASC'),
      query('SELECT * FROM dish_variants ORDER BY sort_order ASC'),
    ]);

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
      try {
        dish.tags = typeof dish.tags === 'string' ? JSON.parse(dish.tags || '[]') : dish.tags || [];
        dish.badges =
          typeof dish.badges === 'string' ? JSON.parse(dish.badges || '[]') : dish.badges || [];
      } catch {
        dish.tags = [];
        dish.badges = [];
      }
    }

    return res.json(dishes);
  } catch (err) {
    next(err);
  }
});

router.post('/dishes', async (req, res) => {
  try {
    const {
      name,
      description,
      category_id,
      serving_note,
      price_type = 'single',
      base_price,
      special_price_override,
      variants = [],
      images = [],
      tags = ['veg'],
      spice_level = 'none',
      badges = [],
      is_available = 1,
      is_visible = 1,
      scope = 'both',
      sort_order = 0,
    } = req.body || {};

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

    await withTransaction(async () => {
      await query(
        `INSERT INTO dishes (
          id, name, description, category_id, serving_note, price_type, base_price, special_price,
          special_price_override, tags, spice_level, badges, is_available, is_visible, scope, sort_order, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        [
          id,
          String(name).trim(),
          description || '',
          category_id,
          serving_note || '',
          price_type,
          Number(base_price) || 0,
          specialPrice,
          hasDishOverride ? Number(special_price_override) : null,
          JSON.stringify(tags),
          spice_level,
          JSON.stringify(badges),
          is_available ? 1 : 0,
          is_visible ? 1 : 0,
          scope,
          Number(sort_order) || 0,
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
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE dishes SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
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
    const allowedActions = ['set_available', 'set_visible', 'move_category', 'delete'];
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
    const price_type = body.price_type !== undefined ? body.price_type : existing.price_type;
    const base_price = body.base_price !== undefined ? body.base_price : existing.base_price;
    const special_price_override =
      body.special_price_override !== undefined
        ? body.special_price_override
        : existing.special_price_override;
    const tags =
      body.tags !== undefined
        ? body.tags
        : typeof existing.tags === 'string'
        ? JSON.parse(existing.tags || '[]')
        : existing.tags || [];
    const spice_level =
      body.spice_level !== undefined ? body.spice_level : existing.spice_level || 'none';
    const badges =
      body.badges !== undefined
        ? body.badges
        : typeof existing.badges === 'string'
        ? JSON.parse(existing.badges || '[]')
        : existing.badges || [];
    const is_available =
      body.is_available !== undefined ? (body.is_available ? 1 : 0) : existing.is_available;
    const is_visible =
      body.is_visible !== undefined ? (body.is_visible ? 1 : 0) : existing.is_visible;
    const scope = body.scope !== undefined ? body.scope : existing.scope;
    const sort_order = body.sort_order !== undefined ? body.sort_order : existing.sort_order;

    if (!name || !String(name).trim()) return res.status(400).json({ error: 'Dish name cannot be empty' });
    if (!category_id) return res.status(400).json({ error: 'Category cannot be empty' });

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
          name = $1, description = $2, category_id = $3, serving_note = $4, price_type = $5,
          base_price = $6, special_price = $7, special_price_override = $8, tags = $9,
          spice_level = $10, badges = $11, is_available = $12, is_visible = $13, scope = $14,
          sort_order = $15, updated_at = $16
        WHERE id = $17`,
        [
          String(name).trim(),
          description || '',
          category_id,
          serving_note || '',
          price_type,
          Number(base_price) || 0,
          specialPrice,
          hasDishOverride ? Number(special_price_override) : null,
          JSON.stringify(tags),
          spice_level,
          JSON.stringify(badges),
          is_available,
          is_visible,
          scope,
          Number(sort_order) || 0,
          now,
          id,
        ]
      );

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

    for (const oldPid of cloudinaryIdsToDelete) {
      await cloudinaryService.deleteAsset(oldPid, 'image');
    }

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
    const images = await query('SELECT public_id FROM dish_images WHERE dish_id = $1', [id]);
    for (const img of images) {
      if (img.public_id) {
        await cloudinaryService.deleteAsset(img.public_id, 'image');
      }
    }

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
          id, name, description, category_id, serving_note, price_type, base_price, special_price,
          special_price_override, tags, spice_level, badges, is_available, is_visible, scope, sort_order, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        [
          newId,
          `${original.name} (Copy)`,
          original.description,
          original.category_id,
          original.serving_note,
          original.price_type,
          original.base_price,
          original.special_price,
          original.special_price_override,
          original.tags,
          original.spice_level,
          original.badges,
          original.is_available,
          original.is_visible,
          original.scope,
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

    if (old.video_public_id && old.video_public_id !== video_public_id) {
      await cloudinaryService.deleteAsset(old.video_public_id, 'video');
    }
    if (old.poster_public_id && old.poster_public_id !== poster_public_id) {
      await cloudinaryService.deleteAsset(old.poster_public_id, 'image');
    }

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
      bg_color = '#1E7B46',
      hover_color = '#ea580c',
      is_enabled = 1,
    } = req.body || {};

    if (!label || !String(label).trim()) {
      return res.status(400).json({ error: 'Button label is required.' });
    }
    if (!isSafeActionUrl(url)) {
      return res.status(400).json({ error: 'Invalid button URL scheme.' });
    }
    const safeBgColor = isSafeHexColor(bg_color) ? bg_color.trim() : '#1E7B46';
    const safeHoverColor = isSafeHexColor(hover_color) ? hover_color.trim() : '#ea580c';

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
