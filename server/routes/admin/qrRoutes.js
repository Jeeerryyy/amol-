import express from 'express';
import { query } from '../../db/connection.js';
import { checkDownloadRateLimit } from '../../middleware/rateLimiter.js';
import {
  generateQRCode,
  generateStandSVG,
  generateTableTentPDF,
  resolveStandTemplate,
} from '../../services/qrService.js';
import { qrCreateSchema, qrUpdateSchema } from '../../validation/schemas.js';
import { isSafeRedirectDestination, parseSchemaBody } from './shared.js';

const router = express.Router();

// ============================================================================
// AUTHENTICATED QR CODE ASSET DOWNLOADS (PNG, SVG, A5 PDF STANDS)
// ============================================================================
router.get('/qr-codes/:id/download', async (req, res, next) => {
  try {
    const clientIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    if (!checkDownloadRateLimit(clientIp)) {
      return res.status(429).json({ error: 'Download rate limit reached. Please wait a moment.' });
    }

    const { id } = req.params;
    const format = String(req.query.format || 'png').toLowerCase();
    const requestedTemplate = String(req.query.template || '').toLowerCase();
    const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
    if (!['png', 'svg', 'pdf', 'stand-svg', 'stand-pdf'].includes(format)) {
      return res
        .status(400)
        .json({ error: 'Unsupported format. Use png, svg, pdf, stand-svg, or stand-pdf.' });
    }

    const qrs = await query('SELECT * FROM qr_codes WHERE id = $1 OR slug = $1', [id]);
    if (qrs.length === 0) return res.status(404).send('QR Code not found');

    const qr = qrs[0];
    const reqHost = String(req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim();
    const reqProto = String(req.get('x-forwarded-proto') || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const fallbackOrigin = reqHost ? `${reqProto}://${reqHost}` : 'http://localhost:5173';
    const siteUrl = (process.env.SITE_URL || fallbackOrigin).replace(/\/$/, '');
    const slug = (qr.slug || qr.id).replace(/[^a-z0-9_-]/gi, '-');
    const encodedQrUrl = `${siteUrl}/qr/${slug}`;
    const resolvedTemplate = resolveStandTemplate({
      id: qr.id,
      slug: qr.slug,
      label: qr.label,
      destination: qr.destination,
      template: requestedTemplate,
    });

    if (format === 'svg') {
      const svgString = await generateQRCode(encodedQrUrl, 'svg');
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', `${disposition}; filename="${slug}-qr.svg"`);
      return res.send(svgString);
    } else if (format === 'stand-svg') {
      const standSvg = await generateStandSVG({
        qrUrl: encodedQrUrl,
        id: qr.id,
        slug: qr.slug,
        label: qr.label,
        destination: qr.destination,
        template: resolvedTemplate,
      });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', `${disposition}; filename="${slug}-${resolvedTemplate}-stand.svg"`);
      return res.send(standSvg);
    } else if (format === 'pdf' || format === 'stand-pdf') {
      const pdfBuffer = await generateTableTentPDF({
        qrUrl: encodedQrUrl,
        id: qr.id,
        slug: qr.slug,
        label: qr.label,
        destination: qr.destination,
        template: resolvedTemplate,
        restaurantName: 'Amol Veg Resto',
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${slug}-${resolvedTemplate}-stand.pdf"`);
      return res.send(pdfBuffer);
    } else {
      const pngBuffer = await generateQRCode(encodedQrUrl, 'png');
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `${disposition}; filename="${slug}-qr.png"`);
      return res.send(pngBuffer);
    }
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// QR CODES MANAGEMENT (Single Aggregate Query — No N+1)
// ============================================================================
router.get('/qr-codes', async (req, res, next) => {
  try {
    const [qrs, scanAggs] = await Promise.all([
      query('SELECT * FROM qr_codes ORDER BY created_at ASC, id ASC'),
      query('SELECT qr_id, COUNT(*) as count FROM scans GROUP BY qr_id'),
    ]);

    const countByKey = new Map();
    for (const row of scanAggs) {
      if (row.qr_id) {
        countByKey.set(String(row.qr_id), Number(row.count ?? 0));
      }
    }

    for (const qr of qrs) {
      const byId = countByKey.get(String(qr.id)) || 0;
      const bySlug = qr.slug && qr.slug !== qr.id ? countByKey.get(String(qr.slug)) || 0 : 0;
      qr.scanCount = byId + bySlug;
      qr.recommendedTemplate = resolveStandTemplate(qr);
    }

    return res.json(qrs);
  } catch (err) {
    next(err);
  }
});

router.post('/qr-codes', async (req, res, next) => {
  try {
    const { label, slug, destination, is_enabled } = req.body || {};
    const parsed = parseSchemaBody(qrCreateSchema, {
      label,
      destination: destination !== undefined && destination !== null ? String(destination) : '/menu/',
      slug,
    });
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const destStr = parsed.data.destination.trim();
    if (!isSafeRedirectDestination(destStr)) {
      return res
        .status(400)
        .json({ error: 'Invalid destination URL. Only http(s) URLs or internal routes are allowed.' });
    }

    const rawSlug = parsed.data.slug || parsed.data.label;
    const cleanSlug = rawSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    if (!cleanSlug) {
      return res.status(400).json({ error: 'Valid slug is required (alphanumeric, dashes).' });
    }

    const existing = await query('SELECT id FROM qr_codes WHERE slug = $1 OR id = $1', [cleanSlug]);
    if (existing.length > 0) {
      return res.status(400).json({ error: `Slug "${cleanSlug}" is already taken.` });
    }

    const id = `qr_${cleanSlug}_${Date.now().toString(36)}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO qr_codes (id, slug, label, destination, is_enabled, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [id, cleanSlug, parsed.data.label, destStr, is_enabled !== false ? 1 : 0, now, now]
    );

    return res.status(201).json({ success: true, id, slug: cleanSlug });
  } catch (err) {
    next(err);
  }
});

router.put('/qr-codes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = parseSchemaBody(qrUpdateSchema, req.body || {});
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const { label, slug, destination, is_enabled } = req.body || {};
    const qrs = await query('SELECT * FROM qr_codes WHERE id = $1', [id]);
    if (qrs.length === 0) return res.status(404).json({ error: 'QR Code not found' });

    const destStr =
      destination !== undefined && destination !== null
        ? String(destination).trim()
        : qrs[0].destination;
    if (!isSafeRedirectDestination(destStr)) {
      return res
        .status(400)
        .json({ error: 'Invalid destination URL. Only http(s) URLs or internal routes are allowed.' });
    }

    let cleanSlug = (slug || qrs[0].slug || id)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    if (!cleanSlug) cleanSlug = id;

    const existing = await query('SELECT id FROM qr_codes WHERE slug = $1 AND id != $2', [cleanSlug, id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: `Slug "${cleanSlug}" is already in use by another QR code.` });
    }

    const enabledVal =
      is_enabled === undefined ? (qrs[0].is_enabled ? 1 : 0) : is_enabled ? 1 : 0;
    const now = new Date().toISOString();

    await query(
      'UPDATE qr_codes SET label = $1, slug = $2, destination = $3, is_enabled = $4, updated_at = $5 WHERE id = $6',
      [label?.trim() || qrs[0].label, cleanSlug, destStr, enabledVal, now, id]
    );

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/qr-codes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (['menu', 'special', 'review'].includes(id)) {
      return res.status(400).json({
        error: 'Core system QR codes cannot be deleted. You can pause or edit their destination anytime.',
      });
    }

    const existing = await query('SELECT id FROM qr_codes WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'QR Code not found' });
    }

    await query('DELETE FROM qr_codes WHERE id = $1', [id]);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
