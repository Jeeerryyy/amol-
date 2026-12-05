import express from 'express';
import { query } from '../../db/connection.js';
import { cloudinaryService } from '../../services/cloudinaryService.js';
import { aggregateScanAnalytics } from '../../services/analyticsService.js';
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
      folder: folder || 'amol-veg-resto/dishes',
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

    const scanAggSql = `
      SELECT
        COUNT(*) AS all_total,
        SUM(CASE WHEN qr_id = 'menu' THEN 1 ELSE 0 END) AS all_main,
        SUM(CASE WHEN qr_id = 'special' THEN 1 ELSE 0 END) AS all_special,
        SUM(CASE WHEN created_at >= $1 THEN 1 ELSE 0 END) AS today_total,
        SUM(CASE WHEN qr_id = 'menu' AND created_at >= $1 THEN 1 ELSE 0 END) AS today_main,
        SUM(CASE WHEN qr_id = 'special' AND created_at >= $1 THEN 1 ELSE 0 END) AS today_special,
        SUM(CASE WHEN created_at >= $2 THEN 1 ELSE 0 END) AS d7_total,
        SUM(CASE WHEN qr_id = 'menu' AND created_at >= $2 THEN 1 ELSE 0 END) AS d7_main,
        SUM(CASE WHEN qr_id = 'special' AND created_at >= $2 THEN 1 ELSE 0 END) AS d7_special,
        SUM(CASE WHEN created_at >= $3 THEN 1 ELSE 0 END) AS d30_total,
        SUM(CASE WHEN qr_id = 'menu' AND created_at >= $3 THEN 1 ELSE 0 END) AS d30_main,
        SUM(CASE WHEN qr_id = 'special' AND created_at >= $3 THEN 1 ELSE 0 END) AS d30_special
      FROM scans
    `;

    const dishAggSql = `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN is_available = 0 THEN 1 ELSE 0 END) AS sold_out,
        SUM(CASE WHEN is_visible = 0 THEN 1 ELSE 0 END) AS hidden,
        SUM(CASE WHEN scope = 'special_only' THEN 1 ELSE 0 END) AS special_only,
        SUM(CASE WHEN scope = 'both' THEN 1 ELSE 0 END) AS both_scope
      FROM dishes
      WHERE deleted_at IS NULL
    `;

    const reviewAggSql = `
      SELECT
        SUM(CASE WHEN event_type = 'started' THEN 1 ELSE 0 END) AS started,
        SUM(CASE WHEN event_type = 'submitted' THEN 1 ELSE 0 END) AS submitted,
        AVG(CASE WHEN event_type = 'submitted' AND stars IS NOT NULL THEN stars ELSE NULL END) AS avg_stars
      FROM review_events
    `;

    const [scanAggRows, rangeAgg, dishAggRows, reviewAggRows] = await Promise.all([
      query(scanAggSql, [todayStart, sevenDaysAgo, thirtyDaysAgo]),
      aggregateScanAnalytics({ startDate, endDate }),
      query(dishAggSql),
      query(reviewAggSql),
    ]);

    const scanAgg = scanAggRows?.[0] || {};
    const dishAgg = dishAggRows?.[0] || {};
    const revAgg = reviewAggRows?.[0] || {};

    const avgStarsNum = Number(revAgg?.avg_stars);
    const averageStars = Number.isFinite(avgStarsNum) && avgStarsNum > 0 ? avgStarsNum.toFixed(1) : '0.0';
    const revStartedCount = Number(revAgg?.started ?? 0);
    const revSubmittedCount = Number(revAgg?.submitted ?? 0);

    return res.json({
      kpis: {
        today: {
          total: Number(scanAgg?.today_total ?? 0),
          main: Number(scanAgg?.today_main ?? 0),
          special: Number(scanAgg?.today_special ?? 0),
        },
        last7Days: {
          total: Number(scanAgg?.d7_total ?? 0),
          main: Number(scanAgg?.d7_main ?? 0),
          special: Number(scanAgg?.d7_special ?? 0),
        },
        last30Days: {
          total: Number(scanAgg?.d30_total ?? 0),
          main: Number(scanAgg?.d30_main ?? 0),
          special: Number(scanAgg?.d30_special ?? 0),
        },
        allTime: {
          total: Number(scanAgg?.all_total ?? 0),
          main: Number(scanAgg?.all_main ?? 0),
          special: Number(scanAgg?.all_special ?? 0),
        },
      },
      scansList: rangeAgg.scansList,
      totalRangeScans: rangeAgg.totalRangeScans,
      peakHours: rangeAgg.peakHours,
      daysOfWeek: rangeAgg.daysOfWeek,
      devices: rangeAgg.devices,
      osBreakdown: rangeAgg.osBreakdown,
      menuHealth: {
        totalDishes: Number(dishAgg?.total ?? 0),
        soldOut: Number(dishAgg?.sold_out ?? 0),
        hidden: Number(dishAgg?.hidden ?? 0),
        mainMenuCount: Number(dishAgg?.both_scope ?? 0),
        specialMenuCount: Number(dishAgg?.both_scope ?? 0) + Number(dishAgg?.special_only ?? 0),
      },
      reviews: {
        started: revStartedCount,
        submitted: revSubmittedCount,
        conversionPercent: revStartedCount
          ? Math.round((revSubmittedCount / revStartedCount) * 100)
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
