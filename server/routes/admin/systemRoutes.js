import express from 'express';
import { query, withTransaction } from '../../db/connection.js';
import {
  getPricingSettings,
  recalculateAllNonOverriddenPrices,
} from '../../services/pricingService.js';
import { exportContentBackup, exportScansCsv, exportReviewsCsv } from '../../services/exportService.js';
import { settingsUpdateSchema } from '../../validation/schemas.js';
import { clearPublicCache } from '../../lib/publicCache.js';
import { DEFAULT_MENU_TABS_ORDER, normalizeMenuTabsOrder } from '../../../menuTabs.config.js';
import { parseSchemaBody } from './shared.js';

const router = express.Router();

// ============================================================================
// SETTINGS & PRICING
// ============================================================================
router.get('/settings', async (req, res, next) => {
  try {
    const [{ markup, rounding }, settingRows] = await Promise.all([
      getPricingSettings(),
      query("SELECT key, value FROM settings WHERE key IN ('dish_images_mode', 'menu_tabs_order', 'dish_custom_order_saved', 'category_custom_order_saved')"),
    ]);
    const rowMap = new Map(settingRows.map((r) => [r.key, r.value]));
    const rawMode = String(rowMap.get('dish_images_mode') || 'off').trim();
    const dishImagesMode = ['off', 'selected', 'all'].includes(rawMode) ? rawMode : 'off';
    const menuTabsOrder = normalizeMenuTabsOrder(rowMap.get('menu_tabs_order'));
    return res.json({
      special_markup_percent: markup,
      rounding_step: rounding,
      dish_images_mode: dishImagesMode,
      menu_tabs_order: menuTabsOrder,
      dish_custom_order_saved: rowMap.get('dish_custom_order_saved') === '1',
      category_custom_order_saved: rowMap.get('category_custom_order_saved') === '1',
    });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const parsed = parseSchemaBody(settingsUpdateSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const { special_markup_percent, rounding_step, dish_images_mode, menu_tabs_order } = parsed.data;
    const normalizedTabsOrder =
      menu_tabs_order !== undefined ? normalizeMenuTabsOrder(menu_tabs_order) : undefined;
    const now = new Date().toISOString();

    const result = await withTransaction(async () => {
      if (special_markup_percent !== undefined) {
        const markupVal = String(special_markup_percent);
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('special_markup_percent', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [markupVal, now]
        );
      }

      if (rounding_step !== undefined) {
        const roundVal = String(rounding_step);
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('rounding_step', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [roundVal, now]
        );
      }

      if (dish_images_mode !== undefined) {
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('dish_images_mode', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [dish_images_mode, now]
        );
      }

      if (normalizedTabsOrder !== undefined) {
        const isDefaultTabs = JSON.stringify(normalizedTabsOrder) === JSON.stringify(DEFAULT_MENU_TABS_ORDER);
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_order', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [JSON.stringify(normalizedTabsOrder), now]
        );
        await query(
          "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_custom_order_saved', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
          [isDefaultTabs ? '0' : '1', now]
        );
      }

      if (special_markup_percent !== undefined || rounding_step !== undefined) {
        return recalculateAllNonOverriddenPrices();
      }
      return { updatedDishes: 0, updatedVariants: 0 };
    });

    clearPublicCache();

    const message =
      special_markup_percent !== undefined || rounding_step !== undefined
        ? `Pricing settings saved. Updated ${result.updatedDishes} dish(es) and ${result.updatedVariants} variant(s).`
        : normalizedTabsOrder !== undefined && dish_images_mode === undefined
          ? 'Menu tab order saved and applied to live menu.'
          : 'Menu display settings saved.';

    return res.json({
      success: true,
      message,
      dish_images_mode,
      menu_tabs_order: normalizedTabsOrder,
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// DATA EXPORT (JSON content, CSV scans & review events)
// ============================================================================
router.get('/export/content', async (req, res, next) => {
  try {
    const includeAnalytics = req.query.includeAnalytics !== 'false';
    const exportData = await exportContentBackup({ includeAnalytics });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="amol-content-export-${Date.now()}.json"`);
    return res.send(JSON.stringify(exportData, null, 2));
  } catch (err) {
    next(err);
  }
});

router.get('/export/scans', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const csv = await exportScansCsv({ from, to });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="scan-analytics-${Date.now()}.csv"`);
    return res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/export/reviews', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const csv = await exportReviewsCsv({ from, to });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="review-events-${Date.now()}.csv"`);
    return res.send(csv);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// CUSTOMER CONTACT INQUIRIES MANAGEMENT
// ============================================================================
router.get('/inquiries', async (req, res, next) => {
  try {
    const inquiries = await query('SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 200');
    return res.json(inquiries);
  } catch (err) {
    next(err);
  }
});

router.put('/inquiries/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rawStatus = req.body?.status;
    if (rawStatus !== undefined && !['new', 'resolved'].includes(rawStatus)) {
      return res.status(400).json({ error: 'Invalid status. Use "new" or "resolved".' });
    }
    const existing = await query('SELECT id FROM contact_inquiries WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    const status = rawStatus === 'resolved' ? 'resolved' : 'new';
    await query('UPDATE contact_inquiries SET status = $1 WHERE id = $2', [status, id]);
    return res.json({ success: true, status });
  } catch (err) {
    next(err);
  }
});

router.delete('/inquiries/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT id FROM contact_inquiries WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    await query('DELETE FROM contact_inquiries WHERE id = $1', [id]);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
