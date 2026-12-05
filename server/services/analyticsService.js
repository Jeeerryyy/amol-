import { query, isPostgres } from '../db/connection.js';
import { env } from '../config/env.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function pruneAnalytics(now = new Date()) {
  const retentionDays = Number.isFinite(env.analyticsRetentionDays) && env.analyticsRetentionDays > 0
    ? env.analyticsRetentionDays
    : 400;
  const nowIso = now.toISOString();
  const cutoffIso = new Date(now.getTime() - retentionDays * DAY_MS).toISOString();
  const staleAiDayStart = now.getTime() - 2 * DAY_MS;
  const staleLockoutFirstAttempt = now.getTime() - DAY_MS;

  await query('DELETE FROM scans WHERE created_at < $1', [cutoffIso]);
  await query('DELETE FROM review_events WHERE created_at < $1', [cutoffIso]);
  await query('DELETE FROM sessions WHERE expires_at < $1', [nowIso]);
  await query(
    'DELETE FROM login_attempts WHERE (locked_until IS NOT NULL AND locked_until < $1) OR first_attempt < $2',
    [now.getTime(), staleLockoutFirstAttempt]
  );
  await query('DELETE FROM ai_usage WHERE day_start < $1', [staleAiDayStart]);
}

export async function pruneAnalyticsIfDue() {
  const rows = await query("SELECT value FROM settings WHERE key = 'last_analytics_prune'");
  const last = Number(rows?.[0]?.value || 0);
  if (Number.isFinite(last) && Date.now() - last < 23 * 3600 * 1000) {
    return false;
  }

  await pruneAnalytics();
  const nowIso = new Date().toISOString();
  await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ('last_analytics_prune', $1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
    [String(Date.now()), nowIso]
  );
  return true;
}

function buildEmptyBuckets() {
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
  return { hoursCount, daysCount, devicesCount, osCount };
}

function aggregateInJsFallback(scans) {
  const { hoursCount, daysCount, devicesCount, osCount } = buildEmptyBuckets();
  for (const scan of scans) {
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

  return { hoursCount, daysCount, devicesCount, osCount };
}

/**
 * Aggregates scan metrics directly in SQL across Postgres & SQLite with bounded
 * raw event list output (max 150) and a bounded JS fallback if date parsing hits anomalies.
 */
export async function aggregateScanAnalytics({ startDate, endDate = null }) {
  const whereClause = endDate
    ? 'WHERE created_at >= $1 AND created_at <= $2'
    : 'WHERE created_at >= $1';
  const params = endDate ? [startDate, endDate] : [startDate];

  const recentRowsPromise = query(
    `SELECT id, qr_id, device_type, os, browser, created_at
     FROM scans ${whereClause}
     ORDER BY created_at DESC LIMIT 150`,
    params
  );

  const countSql = `SELECT COUNT(*) AS count FROM scans ${whereClause}`;

  const hourSql = isPostgres
    ? `SELECT EXTRACT(HOUR FROM (created_at::timestamptz AT TIME ZONE 'Asia/Kolkata'))::int AS bucket,
              SUM(CASE WHEN qr_id = 'menu' THEN 1 ELSE 0 END) AS main,
              SUM(CASE WHEN qr_id = 'special' THEN 1 ELSE 0 END) AS special,
              COUNT(*) AS total
       FROM scans ${whereClause}
       GROUP BY 1 ORDER BY 1`
    : `SELECT CAST(strftime('%H', datetime(created_at, '+330 minutes')) AS INTEGER) AS bucket,
              SUM(CASE WHEN qr_id = 'menu' THEN 1 ELSE 0 END) AS main,
              SUM(CASE WHEN qr_id = 'special' THEN 1 ELSE 0 END) AS special,
              COUNT(*) AS total
       FROM scans ${whereClause}
       GROUP BY 1 ORDER BY 1`;

  const daySql = isPostgres
    ? `SELECT EXTRACT(DOW FROM (created_at::timestamptz AT TIME ZONE 'Asia/Kolkata'))::int AS bucket,
              SUM(CASE WHEN qr_id = 'menu' THEN 1 ELSE 0 END) AS main,
              SUM(CASE WHEN qr_id = 'special' THEN 1 ELSE 0 END) AS special,
              COUNT(*) AS total
       FROM scans ${whereClause}
       GROUP BY 1 ORDER BY 1`
    : `SELECT CAST(strftime('%w', datetime(created_at, '+330 minutes')) AS INTEGER) AS bucket,
              SUM(CASE WHEN qr_id = 'menu' THEN 1 ELSE 0 END) AS main,
              SUM(CASE WHEN qr_id = 'special' THEN 1 ELSE 0 END) AS special,
              COUNT(*) AS total
       FROM scans ${whereClause}
       GROUP BY 1 ORDER BY 1`;

  const deviceSql = `SELECT COALESCE(device_type, 'Other') AS label, COUNT(*) AS total FROM scans ${whereClause} GROUP BY 1`;
  const osSql = `SELECT COALESCE(os, 'Unknown') AS label, COUNT(*) AS total FROM scans ${whereClause} GROUP BY 1`;

  try {
    const [recentDesc, countRows, hourRows, dayRows, deviceRows, osRows] = await Promise.all([
      recentRowsPromise,
      query(countSql, params),
      query(hourSql, params),
      query(daySql, params),
      query(deviceSql, params),
      query(osSql, params),
    ]);

    const { hoursCount, daysCount, devicesCount, osCount } = buildEmptyBuckets();

    for (const r of hourRows) {
      const h = Number(r.bucket);
      if (Number.isInteger(h) && h >= 0 && h < 24) {
        hoursCount[h].main = Number(r.main ?? 0);
        hoursCount[h].special = Number(r.special ?? 0);
        hoursCount[h].total = Number(r.total ?? 0);
      }
    }

    for (const r of dayRows) {
      const d = Number(r.bucket);
      if (Number.isInteger(d) && d >= 0 && d <= 6) {
        daysCount[d].main = Number(r.main ?? 0);
        daysCount[d].special = Number(r.special ?? 0);
        daysCount[d].total = Number(r.total ?? 0);
      }
    }

    for (const r of deviceRows) {
      const key = String(r.label || 'Other');
      const cnt = Number(r.total ?? 0);
      if (devicesCount[key] !== undefined) devicesCount[key] += cnt;
      else devicesCount.Other += cnt;
    }

    for (const r of osRows) {
      const key = String(r.label || 'Unknown');
      osCount[key] = Number(r.total ?? 0);
    }

    const totalRangeScans = Number(countRows?.[0]?.count ?? recentDesc.length);
    return {
      scansList: [...recentDesc].reverse(),
      totalRangeScans,
      peakHours: hoursCount,
      daysOfWeek: daysCount,
      devices: devicesCount,
      osBreakdown: osCount,
    };
  } catch (err) {
    console.warn('[Analytics] SQL aggregation fallback triggered:', err.message);
    const boundedScansDesc = await query(
      `SELECT id, qr_id, device_type, os, browser, created_at
       FROM scans ${whereClause}
       ORDER BY created_at DESC LIMIT 50000`,
      params
    );
    const scansChrono = [...boundedScansDesc].reverse();
    const agg = aggregateInJsFallback(scansChrono);
    return {
      scansList: scansChrono.slice(-150),
      totalRangeScans: scansChrono.length,
      peakHours: agg.hoursCount,
      daysOfWeek: agg.daysCount,
      devices: agg.devicesCount,
      osBreakdown: agg.osCount,
    };
  }
}

export default { pruneAnalytics, pruneAnalyticsIfDue, aggregateScanAnalytics };
