import express from 'express';
import { query, withTransaction } from '../../db/connection.js';
import {
  getPricingSettings,
  recalculateAllNonOverriddenPrices,
} from '../../services/pricingService.js';
import { exportContentBackup, exportScansCsv, exportReviewsCsv } from '../../services/exportService.js';
import { settingsUpdateSchema } from '../../validation/schemas.js';
import { clearPublicCache } from '../../lib/publicCache.js';
import { parseSchemaBody } from './shared.js';

const router = express.Router();

// ============================================================================
// SETTINGS & PRICING
// ============================================================================
router.get('/settings', async (req, res, next) => {
  try {
    const { markup, rounding } = await getPricingSettings();
    return res.json({
      special_markup_percent: markup,
      rounding_step: rounding,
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

    const { special_markup_percent, rounding_step } = parsed.data;
    const now = new Date().toISOString();

    const result = await withTransaction(async () => {
      if (special_markup_percent !== undefined) {
        const markupVal = String(special_markup_percent);
        await query("UPDATE settings SET value = $1, updated_at = $2 WHERE key = 'special_markup_percent'", [
          markupVal,
          now,
        ]);
      }

      if (rounding_step !== undefined) {
        const roundVal = String(rounding_step);
        await query("UPDATE settings SET value = $1, updated_at = $2 WHERE key = 'rounding_step'", [
          roundVal,
          now,
        ]);
      }

      return recalculateAllNonOverriddenPrices();
    });

    clearPublicCache();

    return res.json({
      success: true,
      message: `Pricing settings saved. Updated ${result.updatedDishes} dish(es) and ${result.updatedVariants} variant(s).`,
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
