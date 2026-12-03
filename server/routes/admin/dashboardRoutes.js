import express from 'express';
import { query } from '../../db/connection.js';
import { cloudinaryService } from '../../services/cloudinaryService.js';
import { getIstMidnightIso } from './shared.js';

const router = express.Router();

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateParam(raw, isEndOfDay = false) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Date-only YYYY-MM-DD interpreted in Asia/Kolkata boundaries
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    const utcMidnight = Date.UTC(y, m - 1, d, isEndOfDay ? 23 : 0, isEndOfDay ? 59 : 0, isEndOfDay ? 59 : 0, isEndOfDay ? 999 : 0);
    const date = new Date(utcMidnight - IST_OFFSET_MS);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

// ============================================================================
// CLOUDINARY DIRECT UPLOAD SIGNATURE
// ============================================================================
router.post('/cloudinary-sign', (req, res) => {
  try {
    const { folder, resourceType } = req.body || {};
    const signatureData = cloudinaryService.generateUploadSignature({
      folder: folder || 'restaurant/dishes',
      resourceType: resourceType || 'image',
    });
    return res.json(signatureData);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ============================================================================
// DASHBOARD ANALYTICS (Filtered by Date Range in Asia/Kolkata)
// ============================================================================
router.get('/dashboard', async (req, res) => {
  try {
    const range = String(req.query.range || '7D'); // Today, 7D, 30D, 90D, All, Custom
    const now = new Date();
    const todayStart = getIstMidnightIso(now);

    let startDate;
    let endDate = null;

    if (range === 'Today') {
      startDate = todayStart;
    } else if (range === '7D') {
      startDate = new Date(now.getTime() - 7 * DAY_MS).toISOString();
    } else if (range === '30D') {
      startDate = new Date(now.getTime() - 30 * DAY_MS).toISOString();
    } else if (range === '90D') {
      startDate = new Date(now.getTime() - 90 * DAY_MS).toISOString();
    } else if (range === 'Custom' && req.query.from) {
      const parsedFrom = parseDateParam(String(req.query.from), false);
      if (parsedFrom === undefined || parsedFrom === null) {
        return res.status(400).json({ error: 'Invalid "from" date parameter.' });
      }
      startDate = parsedFrom;

      if (req.query.to) {
        const parsedTo = parseDateParam(String(req.query.to), true);
        if (parsedTo === undefined || parsedTo === null) {
          return res.status(400).json({ error: 'Invalid "to" date parameter.' });
        }
        endDate = parsedTo;
        if (endDate < startDate) {
          return res.status(400).json({ error: '"to" date cannot be earlier than "from" date.' });
        }
      }
    } else if (req.query.from) {
      const parsedFrom = parseDateParam(String(req.query.from), false);
      if (parsedFrom === undefined) {
        return res.status(400).json({ error: 'Invalid "from" date parameter.' });
      }
      startDate = parsedFrom || new Date(0).toISOString();
    } else {
      startDate = new Date(0).toISOString();
    }

    const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS).toISOString();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY_MS).toISOString();

    const [allScans] = await query('SELECT COUNT(*) as count FROM scans');
    const [allMainScans] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu'");
    const [allSpecialScans] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'special'");

    const [todayScans] = await query('SELECT COUNT(*) as count FROM scans WHERE created_at >= $1', [todayStart]);
    const [todayMain] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu' AND created_at >= $1", [todayStart]);
    const [todaySpecial] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'special' AND created_at >= $1", [todayStart]);

    const [sevenDaysScans] = await query('SELECT COUNT(*) as count FROM scans WHERE created_at >= $1', [sevenDaysAgo]);
    const [sevenDaysMain] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu' AND created_at >= $1", [sevenDaysAgo]);
    const [sevenDaysSpecial] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'special' AND created_at >= $1", [sevenDaysAgo]);

    const [thirtyDaysScans] = await query('SELECT COUNT(*) as count FROM scans WHERE created_at >= $1', [thirtyDaysAgo]);
    const [thirtyDaysMain] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'menu' AND created_at >= $1", [thirtyDaysAgo]);
    const [thirtyDaysSpecial] = await query("SELECT COUNT(*) as count FROM scans WHERE qr_id = 'special' AND created_at >= $1", [thirtyDaysAgo]);

    const rangeScans = endDate
      ? await query(
          'SELECT id, qr_id, device_type, os, browser, created_at FROM scans WHERE created_at >= $1 AND created_at <= $2 ORDER BY created_at ASC',
          [startDate, endDate]
        )
      : await query(
          'SELECT id, qr_id, device_type, os, browser, created_at FROM scans WHERE created_at >= $1 ORDER BY created_at ASC',
          [startDate]
        );

    const hoursCount = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      main: 0,
      special: 0,
      total: 0,
    }));

    const daysCount = [
      { day: 'Sun', main: 0, special: 0, total: 0 },
      { day: 'Mon', main: 0, special: 0, total: 0 },
      { day: 'Tue', main: 0, special: 0, total: 0 },
      { day: 'Wed', main: 0, special: 0, total: 0 },
      { day: 'Thu', main: 0, special: 0, total: 0 },
      { day: 'Fri', main: 0, special: 0, total: 0 },
      { day: 'Sat', main: 0, special: 0, total: 0 },
    ];

    const devicesCount = { Android: 0, iOS: 0, Desktop: 0, Other: 0 };
    const osCount = {};

    for (const scan of rangeScans) {
      const date = new Date(scan.created_at);
      if (Number.isNaN(date.getTime())) continue;
      const istDate = new Date(date.getTime() + IST_OFFSET_MS);
      const hour = istDate.getUTCHours();
      const day = istDate.getUTCDay();

      if (hour >= 0 && hour < 24) {
        hoursCount[hour].total += 1;
        if (scan.qr_id === 'menu') hoursCount[hour].main += 1;
        else if (scan.qr_id === 'special') hoursCount[hour].special += 1;
      }

      if (day >= 0 && day <= 6) {
        daysCount[day].total += 1;
        if (scan.qr_id === 'menu') daysCount[day].main += 1;
        else if (scan.qr_id === 'special') daysCount[day].special += 1;
      }

      const dev = scan.device_type || 'Other';
      if (devicesCount[dev] !== undefined) devicesCount[dev] += 1;
      else devicesCount.Other += 1;

      const osName = scan.os || 'Unknown';
      osCount[osName] = (osCount[osName] || 0) + 1;
    }

    const [dishesTotal] = await query('SELECT COUNT(*) as count FROM dishes WHERE deleted_at IS NULL');
    const [dishesSoldOut] = await query('SELECT COUNT(*) as count FROM dishes WHERE is_available = 0 AND deleted_at IS NULL');
    const [dishesHidden] = await query('SELECT COUNT(*) as count FROM dishes WHERE is_visible = 0 AND deleted_at IS NULL');
    const [dishesSpecialOnly] = await query("SELECT COUNT(*) as count FROM dishes WHERE scope = 'special_only' AND deleted_at IS NULL");
    const [dishesBoth] = await query("SELECT COUNT(*) as count FROM dishes WHERE scope = 'both' AND deleted_at IS NULL");

    const [revStarted] = await query("SELECT COUNT(*) as count FROM review_events WHERE event_type = 'started'");
    const [revSubmitted] = await query("SELECT COUNT(*) as count FROM review_events WHERE event_type = 'submitted'");
    const [revAvgStars] = await query(
      "SELECT AVG(stars) as avg_stars FROM review_events WHERE event_type = 'submitted' AND stars IS NOT NULL"
    );

    const avgStarsNum = Number(revAvgStars?.avg_stars);
    const averageStars = Number.isFinite(avgStarsNum) && avgStarsNum > 0 ? avgStarsNum.toFixed(1) : '0.0';

    return res.json({
      kpis: {
        today: {
          total: Number(todayScans?.count ?? 0),
          main: Number(todayMain?.count ?? 0),
          special: Number(todaySpecial?.count ?? 0),
        },
        last7Days: {
          total: Number(sevenDaysScans?.count ?? 0),
          main: Number(sevenDaysMain?.count ?? 0),
          special: Number(sevenDaysSpecial?.count ?? 0),
        },
        last30Days: {
          total: Number(thirtyDaysScans?.count ?? 0),
          main: Number(thirtyDaysMain?.count ?? 0),
          special: Number(thirtyDaysSpecial?.count ?? 0),
        },
        allTime: {
          total: Number(allScans?.count ?? 0),
          main: Number(allMainScans?.count ?? 0),
          special: Number(allSpecialScans?.count ?? 0),
        },
      },
      // Bound raw event list payload size while preserving aggregates across the entire range
      scansList: rangeScans.slice(-150),
      totalRangeScans: rangeScans.length,
      peakHours: hoursCount,
      daysOfWeek: daysCount,
      devices: devicesCount,
      osBreakdown: osCount,
      menuHealth: {
        totalDishes: Number(dishesTotal?.count ?? 0),
        soldOut: Number(dishesSoldOut?.count ?? 0),
        hidden: Number(dishesHidden?.count ?? 0),
        mainMenuCount: Number(dishesBoth?.count ?? 0),
        specialMenuCount: Number(dishesBoth?.count ?? 0) + Number(dishesSpecialOnly?.count ?? 0),
      },
      reviews: {
        started: Number(revStarted?.count ?? 0),
        submitted: Number(revSubmitted?.count ?? 0),
        conversionPercent: Number(revStarted?.count ?? 0)
          ? Math.round((Number(revSubmitted?.count ?? 0) / Number(revStarted.count)) * 100)
          : 0,
        averageStars,
      },
    });
  } catch (err) {
    console.error('[Admin] Dashboard error:', err);
    return res.status(500).json({ error: 'Failed to aggregate dashboard analytics' });
  }
});

export default router;
