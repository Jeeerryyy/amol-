import express from 'express';
import { query, withTransaction } from '../../db/connection.js';
import { clearPublicCache } from '../publicRoutes.js';

const router = express.Router();

router.get('/reviews/config', async (req, res, next) => {
  try {
    const [googleLinkRows, options] = await Promise.all([
      query("SELECT value FROM review_settings WHERE key = 'google_review_url'"),
      query('SELECT * FROM review_options ORDER BY sort_order ASC'),
    ]);
    const url = googleLinkRows?.[0]?.value || '';
    return res.json({
      googleReviewUrl: url,
      google_review_url: url,
      options,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/reviews/google-link', async (req, res, next) => {
  try {
    const url = String(req.body?.url || req.body?.google_review_url || '').trim();
    if (!url || url.length > 500 || !url.startsWith('https://')) {
      return res.status(400).json({ error: 'Google Review URL must begin with https://' });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    const validHosts = ['search.google.com', 'g.page', 'maps.app.goo.gl', 'goo.gl'];
    const isValidHost = validHosts.some(
      (h) => parsedUrl.hostname === h || parsedUrl.hostname.endsWith(`.${h}`)
    );
    if (!isValidHost) {
      return res.status(400).json({
        error: 'Invalid Google URL host. Must be search.google.com, g.page, or maps.app.goo.gl',
      });
    }

    const now = new Date().toISOString();
    await query(
      "UPDATE review_settings SET value = $1, updated_at = $2 WHERE key = 'google_review_url'",
      [url, now]
    );
    clearPublicCache();
    return res.json({ success: true, message: 'Google review link saved successfully.' });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews/options', async (req, res, next) => {
  try {
    const options = await query('SELECT * FROM review_options ORDER BY sort_order ASC');
    return res.json(options);
  } catch (err) {
    next(err);
  }
});

router.post('/reviews/options', async (req, res, next) => {
  try {
    const { label, positive_only, ai_hint } = req.body || {};
    if (!label || !String(label).trim() || String(label).trim().length > 30) {
      return res.status(400).json({ error: 'Option label is required (max 30 characters)' });
    }

    const cleanLabel = String(label).trim();
    const [visibleCount] = await query('SELECT COUNT(*) as count FROM review_options WHERE is_visible = 1');
    if (Number(visibleCount?.count ?? 0) >= 14) {
      return res.status(400).json({ error: 'Cannot add option: Maximum limit of 14 visible options reached.' });
    }

    const id = `opt_${cleanLabel.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 20)}_${Date.now().toString(36)}`;
    const [maxOrder] = await query('SELECT MAX(sort_order) as m FROM review_options');
    const sortOrder = Number(maxOrder?.m || 0) + 1;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO review_options (id, label, positive_only, ai_hint, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [
        id,
        cleanLabel,
        positive_only ? 1 : 0,
        String(ai_hint || '').substring(0, 80),
        1,
        sortOrder,
        now,
        now,
      ]
    );

    clearPublicCache();
    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
});

router.put('/reviews/options/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { label, positive_only, ai_hint, is_visible, sort_order } = req.body || {};

    const existingRows = await query('SELECT * FROM review_options WHERE id = $1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Review option not found.' });
    }
    const existing = existingRows[0];

    if (label !== undefined) {
      const trimmedLabel = String(label).trim();
      if (!trimmedLabel || trimmedLabel.length > 30) {
        return res.status(400).json({ error: 'Label is required and must be at most 30 characters' });
      }
    }

    // Guardrail check if hiding or revealing: min 3, max 14 visible
    if (is_visible !== undefined) {
      const targetVisible = Boolean(is_visible);
      const currentlyVisible = Boolean(existing.is_visible);
      const [currentVisible] = await query(
        'SELECT COUNT(*) as count FROM review_options WHERE is_visible = 1'
      );
      const visCount = Number(currentVisible?.count ?? 0);

      if (!targetVisible && currentlyVisible && visCount <= 3) {
        return res.status(400).json({ error: 'At least 3 visible review options are required.' });
      }
      if (targetVisible && !currentlyVisible && visCount >= 14) {
        return res.status(400).json({ error: 'Maximum 14 visible review options allowed.' });
      }
    }

    const nextLabel = label !== undefined ? String(label).trim() : existing.label;
    const nextPositiveOnly =
      positive_only !== undefined ? (positive_only ? 1 : 0) : Number(existing.positive_only ? 1 : 0);
    const nextAiHint =
      ai_hint !== undefined ? String(ai_hint || '').substring(0, 80) : existing.ai_hint || '';
    const nextVisible =
      is_visible !== undefined ? (is_visible ? 1 : 0) : Number(existing.is_visible ? 1 : 0);
    const nextSortOrder =
      sort_order !== undefined && Number.isFinite(Number(sort_order))
        ? Number(sort_order)
        : Number(existing.sort_order ?? 0);

    const now = new Date().toISOString();
    await query(
      'UPDATE review_options SET label = $1, positive_only = $2, ai_hint = $3, is_visible = $4, sort_order = $5, updated_at = $6 WHERE id = $7',
      [nextLabel, nextPositiveOnly, nextAiHint, nextVisible, nextSortOrder, now, id]
    );

    clearPublicCache();
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/reviews/options/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existingRows = await query('SELECT * FROM review_options WHERE id = $1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Review option not found.' });
    }
    const [currentVisible] = await query(
      'SELECT COUNT(*) as count FROM review_options WHERE is_visible = 1'
    );
    const remainingVisible =
      Number(currentVisible?.count ?? 0) - (existingRows[0].is_visible ? 1 : 0);
    if (remainingVisible < 3) {
      return res.status(400).json({
        error: 'Cannot delete: Minimum 3 visible review options must remain.',
      });
    }

    await query('DELETE FROM review_options WHERE id = $1', [id]);
    clearPublicCache();
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/reviews/options/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE review_options SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
      });
      clearPublicCache();
    }
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews/stats', async (req, res) => {
  try {
    const [countRows, starRows, submittedEvents, dailySubmissions] = await Promise.all([
      query(
        `SELECT
          SUM(CASE WHEN event_type = 'started' THEN 1 ELSE 0 END) AS started,
          SUM(CASE WHEN event_type = 'submitted' THEN 1 ELSE 0 END) AS submitted
         FROM review_events`
      ),
      query(
        "SELECT stars, COUNT(*) as count FROM review_events WHERE event_type = 'submitted' AND stars IS NOT NULL GROUP BY stars"
      ),
      query(
        "SELECT option_ids FROM review_events WHERE event_type = 'submitted' AND option_ids IS NOT NULL"
      ),
      query(
        `SELECT SUBSTR(created_at, 1, 10) as day, COUNT(*) as count
         FROM review_events
         WHERE event_type = 'submitted'
         GROUP BY SUBSTR(created_at, 1, 10)
         ORDER BY day DESC LIMIT 14`
      ),
    ]);

    const counts = countRows?.[0] || {};
    const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sumStars = 0;
    let totalRated = 0;
    for (const r of starRows) {
      const starsVal = Number(r.stars);
      const countVal = Number(r.count ?? 0);
      if (starsVal >= 1 && starsVal <= 5) {
        starCounts[starsVal] = countVal;
        sumStars += starsVal * countVal;
        totalRated += countVal;
      }
    }

    const averageStars = totalRated > 0 ? (sumStars / totalRated).toFixed(1) : '0.0';

    const optionCounts = {};
    for (const ev of submittedEvents) {
      try {
        const ids = JSON.parse(ev.option_ids || '[]');
        for (const oId of ids) {
          optionCounts[oId] = (optionCounts[oId] || 0) + 1;
        }
      } catch {
        // Ignore malformed legacy option payloads
      }
    }

    const startedCount = Number(counts?.started ?? 0);
    const submittedCount = Number(counts?.submitted ?? 0);
    return res.json({
      started: startedCount,
      submitted: submittedCount,
      conversionPercent: startedCount ? Math.round((submittedCount / startedCount) * 100) : 0,
      averageStars,
      starDistribution: starCounts,
      optionSelectionCounts: optionCounts,
      dailyTrend: dailySubmissions.map((d) => ({ ...d, count: Number(d.count ?? 0) })).reverse(),
      notice:
        'Submitted = opened Google review page. We cannot see whether the customer finished posting.',
    });
  } catch (err) {
    console.error('[Admin] Review stats error:', err);
    return res.status(500).json({ error: 'Failed to calculate review analytics' });
  }
});

export default router;
