import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sanitizeHtml from 'sanitize-html';
import { query } from '../db/connection.js';
import { env } from '../config/env.js';
import { parseJsonArray } from '../lib/json.js';
import {
  checkQrRateLimit,
  checkContactRateLimit,
  checkReviewEventsRateLimit,
} from '../middleware/rateLimiter.js';
import {
  getCached,
  setCached,
  clearPublicCache,
  invalidatePublicCache,
  sendCachedJson,
} from '../lib/publicCache.js';
import { REVIEW_CONFIG } from '../../review.config.js';
import { LEGAL_CONFIG } from '../../legal.config.js';
import {
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  normalizeCategoryGroupId,
} from '../../menuTabs.config.js';
import {
  getAssignableTabIds,
  getMenuTabs,
  normalizeCategoryWithTabs,
} from '../services/menuTabsService.js';
import { DEFAULT_MASTER_TAGS } from '../data/tagsCatalog.js';
import { contactInquirySchema, reviewEventSchema } from '../validation/schemas.js';

const router = express.Router();

export { clearPublicCache, invalidatePublicCache };

// Validate dynamic redirect URL scheme (blocks javascript:, data:, vbscript:, protocol-relative //)
function isSafeRedirectDestination(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  // Bare relative path without colon/scheme (e.g. 'menu/')
  return !/^[a-z][a-z0-9+.-]*:/i.test(trimmed);
}

// Device, OS, Browser detection helper
function parseUserAgent(ua = '') {
  const lower = ua.toLowerCase();

  let device_type = 'Desktop';
  if (/mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(lower)) {
    if (/ipad|tablet/i.test(lower)) {
      device_type = 'Tablet';
    } else if (/iphone|ipod/i.test(lower)) {
      device_type = 'iOS';
    } else if (/android/i.test(lower)) {
      device_type = 'Android';
    } else {
      device_type = 'Mobile';
    }
  }

  let os = 'Other';
  if (/android/i.test(lower)) os = 'Android';
  else if (/iphone|ipad|ipod|cpu iphone os/i.test(lower)) os = 'iOS';
  else if (/windows nt/i.test(lower)) os = 'Windows';
  else if (/macintosh|mac os x/i.test(lower)) os = 'macOS';
  else if (/linux/i.test(lower)) os = 'Linux';

  let browser = 'Other';
  if (/chrome|crios/i.test(lower) && !/edg|opr/i.test(lower)) browser = 'Chrome';
  else if (/safari/i.test(lower) && !/chrome|crios|android/i.test(lower)) browser = 'Safari';
  else if (/firefox|fxios/i.test(lower)) browser = 'Firefox';
  else if (/edg/i.test(lower)) browser = 'Edge';

  return { device_type, os, browser };
}

// Helper function to safely escape HTML in fallback pages
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Render branded, high-performance HTML fallback page
function renderQrFallbackPage({
  statusTitle,
  message,
  badgeText = 'Notice',
  primaryBtnText = 'Browse Digital Menu',
  primaryBtnHref = '/menu/',
  secondaryBtnText = 'Visit Homepage',
  secondaryBtnHref = '/',
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(statusTitle)} | Amol Veg Resto</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background-color: #FAF4EC;
      color: #2B170B;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .fallback-card {
      background: #FFFFFF;
      max-width: 440px;
      width: 100%;
      border-radius: 20px;
      padding: 36px 28px;
      border: 1.5px solid #E8DACB;
      box-shadow: 0 10px 30px rgba(43, 23, 11, 0.08);
      text-align: center;
    }
    .brand-eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #C85A17;
      margin-bottom: 12px;
    }
    .status-badge {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 99px;
      background: #FEE2E2;
      color: #991B1B;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 22px;
      font-weight: 750;
      color: #2B170B;
      line-height: 1.3;
      margin-bottom: 12px;
    }
    p {
      font-size: 14.5px;
      line-height: 1.6;
      color: #6B5545;
      margin-bottom: 24px;
    }
    .btn-group {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .btn {
      display: inline-block;
      padding: 12px 20px;
      font-size: 14px;
      font-weight: 650;
      border-radius: 99px;
      text-decoration: none;
      transition: opacity 0.15s ease;
    }
    .btn-primary {
      background-color: #2B170B;
      color: #FAF4EC;
    }
    .btn-secondary {
      background-color: #FAF4EC;
      color: #C85A17;
      border: 1px solid #E8DACB;
    }
    .btn:hover { opacity: 0.9; }
    .footer-help {
      margin-top: 20px;
      font-size: 12.5px;
      color: #8C705F;
    }
    .footer-help a {
      color: #C85A17;
      text-decoration: none;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="fallback-card">
    <div class="brand-eyebrow">Amol Veg Resto · Solapur</div>
    <div><span class="status-badge">${escapeHtml(badgeText)}</span></div>
    <h1>${escapeHtml(statusTitle)}</h1>
    <p>${message}</p>
    <div class="btn-group">
      <a href="${escapeHtml(primaryBtnHref)}" class="btn btn-primary">${escapeHtml(primaryBtnText)}</a>
      <a href="${escapeHtml(secondaryBtnHref)}" class="btn btn-secondary">${escapeHtml(secondaryBtnText)}</a>
    </div>
    <div class="footer-help">
      Need assistance? Call our staff at <a href="tel:+917249664983">+91 72496 64983</a>
    </div>
  </div>
</body>
</html>`;
}

// Filter out non-scan traffic (Admin UI tests, HEAD checks, browser prefetches, bots/link previewers)
const NON_SCAN_QUERY_VALUES = new Set(['1', 'true', 'yes']);

const NON_SCAN_UA_PATTERN =
  /\b(bot|crawler|spider|slurp|bingpreview|yandex|baidu|duckduckbot|sogou|exabot|ia_archiver|petalbot|semrush|ahrefs|mj12bot|dotbot|bytespider|gptbot|claudebot|oai-searchbot|perplexitybot|whatsapp|facebookexternalhit|facebot|meta-externalagent|twitterbot|telegrambot|discordbot|slackbot|slack-imgproxy|linkedinbot|pinterest|skypeuripreview|viber|kakaotalk-scrap|snapchat|embedly|redditbot|vkshare|w3c_validator|applebot|cron-job\.org|uptimerobot|pingdom|statuscake|betteruptime|freshping|datadog|newrelic|site24x7|gtmetrix|pagespeed|lighthouse|chrome-lighthouse|linkchecker|curl|wget|python-requests|python-urllib|aiohttp|httpx|node-fetch|undici|axios|okhttp|go-http-client|apache-httpclient|powershell|postmanruntime|insomnia|httpie|headlesschrome|phantomjs|playwright|puppeteer|selenium|webdriver|cypress)\b/i;

/**
 * Determine whether a /qr/:code request represents a real customer QR scan.
 */
export function shouldCountQrScan(req) {
  if (!req || req.method !== 'GET') return false;

  const queryParams = req.query || {};
  for (const key of ['test', 'preview', 'noscan']) {
    const val = String(queryParams[key] ?? '').trim().toLowerCase();
    if (NON_SCAN_QUERY_VALUES.has(val)) return false;
  }

  const getHeader = (name) => {
    if (typeof req.get === 'function') return req.get(name) || '';
    return req.headers?.[name.toLowerCase()] || '';
  };

  const purposeHeaders = [
    getHeader('sec-purpose'),
    getHeader('purpose'),
    getHeader('x-purpose'),
    getHeader('x-moz'),
  ]
    .join(' ')
    .toLowerCase();
  if (/prefetch|prerender|preview/i.test(purposeHeaders)) return false;

  const secFetchDest = String(getHeader('sec-fetch-dest')).trim().toLowerCase();
  if (secFetchDest && secFetchDest !== 'document') return false;

  const referer = String(getHeader('referer')).trim();
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.pathname.startsWith('/admin')) return false;
    } catch {
      if (/^\/admin(\/|$)/i.test(referer) || /\/admin\b/i.test(referer)) return false;
    }
  }

  const ua = String(getHeader('user-agent')).trim();
  if (!ua) return false;
  if (/^node(\/|\s|$)/i.test(ua)) return false;
  if (NON_SCAN_UA_PATTERN.test(ua)) return false;

  return true;
}

// ============================================================================
// 1. DYNAMIC QR SCAN REDIRECT (/qr/:code and /q/:code)
// Permanent dynamic redirect URL encoded once, destination fully editable anytime.
// ============================================================================
async function handleDynamicQrRedirect(req, res) {
  const rawCode = req.params.code || '';
  const code = rawCode.trim().toLowerCase();
  const clientIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
  const ua = req.get('user-agent') || '';

  try {
    const qrs = await query('SELECT * FROM qr_codes WHERE slug = $1 OR id = $1', [code]);

    if (qrs.length === 0) {
      // Unknown code -> Render clean fallback 404 page
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.status(404).send(
        renderQrFallbackPage({
          statusTitle: 'QR Code Not Found',
          message: `The scanned QR link (<strong>/qr/${escapeHtml(code)}</strong>) is not registered or has been moved.`,
          badgeText: '404 · Unregistered QR',
          primaryBtnText: 'Browse Digital Menu',
          primaryBtnHref: '/menu/',
          secondaryBtnText: 'Visit Homepage',
          secondaryBtnHref: '/',
        })
      );
    }

    const qr = qrs[0];

    // Check if QR code is paused/disabled
    if (!qr.is_enabled) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.status(503).send(
        renderQrFallbackPage({
          statusTitle: 'QR Stand Temporarily Paused',
          message: `The <strong>${escapeHtml(qr.label || 'service')}</strong> QR stand is temporarily paused by our restaurant staff. Please ask our staff for assistance or browse our menu on our website.`,
          badgeText: 'Temporarily Inactive',
          primaryBtnText: 'Browse Digital Menu',
          primaryBtnHref: '/menu/',
          secondaryBtnText: 'Visit Homepage',
          secondaryBtnHref: '/',
        })
      );
    }

    // Check if destination is empty or missing
    if (!qr.destination || !qr.destination.trim()) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.status(200).send(
        renderQrFallbackPage({
          statusTitle: 'Destination In Progress',
          message: `The destination link for <strong>${escapeHtml(qr.label)}</strong> is currently being configured. Please check back in a few moments or ask our team.`,
          badgeText: 'Setup In Progress',
          primaryBtnText: 'Browse Digital Menu',
          primaryBtnHref: '/menu/',
          secondaryBtnText: 'Visit Homepage',
          secondaryBtnHref: '/',
        })
      );
    }

    // 2. Scan Logging: Log genuine human QR scans (throttled per IP; redirects are never blocked)
    if (shouldCountQrScan(req) && checkQrRateLimit(clientIp)) {
      try {
        const { device_type, os, browser } = parseUserAgent(ua);
        const scanId = `scan_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const timestamp = new Date().toISOString();
        const ipHash = crypto.createHash('sha256').update(`${clientIp}:${ua}:${env.ipHashSalt || 'salt'}`).digest('hex');

        // Fast non-blocking query to record scan without delaying customer redirect
        query(
          'INSERT INTO scans (id, qr_id, ip_hash, device_type, os, browser, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [scanId, qr.id, ipHash, device_type, os, browser, timestamp]
        ).catch((err) => console.error('[QR Scan Log Error]', err));
      } catch (logErr) {
        console.error('[QR Scan Parse Error]', logErr);
      }
    }

    // 3. Fast 302 Redirect (<150ms response) with Cache-Control: no-store
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    let destination = qr.destination.trim();
    if (!isSafeRedirectDestination(destination)) {
      destination = '/menu/';
    } else if (!/^https?:\/\//i.test(destination)) {
      if (!destination.startsWith('/') && !destination.startsWith('#')) {
        destination = `/${destination}`;
      }
    }

    return res.redirect(302, destination);
  } catch (err) {
    console.error('[QR Redirect Error]', err);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.redirect(302, '/menu/');
  }
}

router.get('/qr/:code', handleDynamicQrRedirect);
router.get('/q/:code', handleDynamicQrRedirect);

// ============================================================================
// 2. PUBLIC SITE METADATA & CONTENT (/api/public/site)
// ============================================================================
router.get('/api/public/site', async (req, res, next) => {
  const cached = getCached('site_content');
  if (cached) return sendCachedJson(res, cached);

  try {
    const [contentRows, seoRows] = await Promise.all([
      query('SELECT * FROM site_content'),
      query('SELECT * FROM seo_pages'),
    ]);
    const siteData = {};
    for (const r of contentRows) {
      try {
        siteData[r.key] = JSON.parse(r.data);
      } catch {
        siteData[r.key] = r.data;
      }
    }

    const seoData = {};
    for (const s of seoRows) {
      seoData[s.id] = s;
    }

    const payload = {
      content: siteData,
      seo: seoData,
    };

    setCached('site_content', payload, 60);
    return sendCachedJson(res, payload);
  } catch (err) {
    console.warn('[Public API] Database unavailable for /api/public/site, serving static fallback');
    return res.json({
      content: {
        contact: {
          phone: "+91 72496 64983",
          alternate_phone: "+91 81491 73027",
          email: "owner@amolvegresto.in",
          address: "Gala No 2, Plot 16/1, Karnik Nagar Rd, Sakhar Peth, Solapur, Maharashtra 413006",
          hours: "11:00 AM – 11:30 PM",
          whatsapp: "+91 72496 64983",
          maps_url: "https://maps.app.goo.gl/zp7RDvhrkJNiTKri9"
        }
      },
      seo: {}
    });
  }
});

// ============================================================================
// 3. PUBLIC POPULAR DISHES (/api/public/popular-dishes)
// ============================================================================
router.get('/api/public/popular-dishes', async (req, res, next) => {
  const cached = getCached('popular_dishes');
  if (cached) return sendCachedJson(res, cached);

  try {
    const dishes = await query('SELECT * FROM popular_dishes WHERE is_visible = 1 ORDER BY sort_order ASC');
    setCached('popular_dishes', dishes, 60);
    return sendCachedJson(res, dishes);
  } catch (err) {
    console.warn('[Public API] Database unavailable for /api/public/popular-dishes, serving fallback dishes');
    return res.json([
      { id: "pop-1", title: "Crispy Chilli Paneer", name: "Crispy Chilli Paneer", price: "₹150", description: "Fresh cottage cheese cubes tossed with bell peppers & spicy garlic sauce.", imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp", image_url: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp" },
      { id: "pop-2", title: "Paneer Butter Masala", name: "Paneer Butter Masala", price: "₹180", description: "Rich tomato, butter and cashew nut gravy finished with fresh cream.", imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp", image_url: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp" },
      { id: "pop-3", title: "Solapuri Shev Bhaji", name: "Solapuri Shev Bhaji", price: "₹130", description: "Authentic Solapur spicy red gravy topped with crisp gram flour sev.", imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp", image_url: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp" },
      { id: "pop-4", title: "Special Veg Thali", name: "Special Veg Thali", price: "₹220", description: "Complete traditional feast with fresh rotis, seasonal curries, dal and rice.", imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp", image_url: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp" }
    ]);
  }
});

// ============================================================================
// 4. PUBLIC GALLERY (/api/public/gallery)
// ============================================================================
router.get('/api/public/gallery', async (req, res, next) => {
  const cached = getCached('gallery');
  if (cached) return sendCachedJson(res, cached);

  try {
    const items = await query('SELECT * FROM gallery_items WHERE is_visible = 1 ORDER BY sort_order ASC, created_at DESC');
    setCached('gallery', items, 60);
    return sendCachedJson(res, items);
  } catch (err) {
    console.warn('[Public API] Database unavailable for /api/public/gallery, serving fallback gallery');
    return res.json([]);
  }
});

// ============================================================================
// 5. PUBLIC MENU (/api/public/menu/:menuId) - 'main' | 'special'
// ============================================================================
router.get('/api/public/menu/:menuId', async (req, res, next) => {
  const menuId = req.params.menuId === 'special' ? 'special' : 'main';
  const cacheKey = `menu_${menuId}`;

  const cached = getCached(cacheKey);
  if (cached) {
    return sendCachedJson(res, cached, { maxAgeSeconds: 0, sMaxAgeSeconds: 5, swrSeconds: 15 });
  }

  try {
    let dishSql = `
      SELECT id, name, description, category_id, serving_note, ingredient_note, ingredients, gravy_type, main_ingredient, price_type,
             ${menuId === 'special' ? 'special_price AS price' : 'base_price AS price'},
             tags, spice_level, badges, is_available, show_image, order_url, video_url, sort_order
      FROM dishes
      WHERE is_visible = 1 AND deleted_at IS NULL
    `;

    if (menuId === 'main') {
      dishSql += " AND scope = 'both'";
    } else {
      dishSql += " AND scope IN ('both', 'special_only')";
    }

    dishSql += ' ORDER BY sort_order ASC, created_at DESC';

    const variantSql = `
      SELECT dish_id, id, label, ${menuId === 'special' ? 'special_price AS price' : 'base_price AS price'}, sort_order
      FROM dish_variants
      ORDER BY sort_order ASC
    `;

    const [menuRows, dishes, allImages, allVariants, allCategories, seoRows, buttons, menuSettingRows, masterTags, menuTabs] =
      await Promise.all([
        query('SELECT * FROM menus WHERE id = $1', [menuId]),
        query(dishSql),
        query('SELECT dish_id, url FROM dish_images ORDER BY sort_order ASC'),
        query(variantSql),
        query('SELECT * FROM categories WHERE visible = 1 ORDER BY sort_order ASC'),
        query('SELECT * FROM seo_pages WHERE id = $1', [menuId === 'special' ? 'special-menu' : 'menu']),
        query('SELECT * FROM menu_buttons WHERE is_enabled = 1 ORDER BY sort_order ASC'),
        query("SELECT key, value FROM settings WHERE key IN ('dish_images_mode', 'menu_tabs_order', 'dish_custom_order_saved')"),
        query('SELECT id, name, hint, is_custom, sort_order FROM master_tags ORDER BY is_custom ASC, sort_order ASC, name ASC'),
        getMenuTabs(),
      ]);

    const menuSettingMap = new Map(menuSettingRows.map((r) => [r.key, r.value]));
    const rawDishImagesMode = String(menuSettingMap.get('dish_images_mode') || 'off').trim();
    const dishImagesMode = ['off', 'selected', 'all'].includes(rawDishImagesMode) ? rawDishImagesMode : 'off';
    const menuTabsOrder = menuTabs.map((t) => t.id);
    const assignableTabIds = getAssignableTabIds(menuTabs);
    const dishCustomOrderSaved = menuSettingMap.get('dish_custom_order_saved') === '1';

    const menuDetails = menuRows?.[0];
    const seo = seoRows?.[0];

    const imageMap = new Map();
    for (const img of allImages) {
      if (!imageMap.has(img.dish_id)) imageMap.set(img.dish_id, []);
      imageMap.get(img.dish_id).push(img.url);
    }

    const variantMap = new Map();
    for (const v of allVariants) {
      if (!variantMap.has(v.dish_id)) variantMap.set(v.dish_id, []);
      variantMap.get(v.dish_id).push(v);
    }

    const categoryIdsWithDishes = new Set();
    for (const d of dishes) {
      categoryIdsWithDishes.add(d.category_id);
      d.name = String(d.name || '').replace(/\s*\[VERIFY\]\s*/gi, '').trim();
      d.images = imageMap.get(d.id) || [];
      d.variants = d.price_type === 'variants' ? (variantMap.get(d.id) || []) : [];

      d.tags = parseJsonArray(d.tags, []);
      d.badges = parseJsonArray(d.badges, []);
      d.ingredients = parseJsonArray(d.ingredients, []);
      d.ingredient_note = d.ingredient_note || '';
      d.gravy_type = d.gravy_type || 'none';
      d.main_ingredient = d.main_ingredient || '';
      d.spice_level = d.spice_level || 'none';
    }

    const categories = allCategories
      .filter((cat) => categoryIdsWithDishes.has(cat.id))
      .map((cat) => normalizeCategoryWithTabs(cat, assignableTabIds));

    if (!dishCustomOrderSaved) {
      const catOrderById = new Map(categories.map((c, idx) => [c.id, Number.isFinite(Number(c.sort_order)) ? Number(c.sort_order) : idx + 1]));
      dishes.sort((a, b) => {
        const orderA = catOrderById.get(a.category_id) ?? 9999;
        const orderB = catOrderById.get(b.category_id) ?? 9999;
        if (orderA !== orderB) return orderA - orderB;
        return String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' });
      });
    }

    const payload = {
      menu: menuDetails || {
        id: menuId,
        title: menuId === 'special' ? 'Special Menu' : 'Menu',
        subtitle: menuId === 'special' ? 'Exclusive Dining Delights' : 'Pure Vegetarian Delights',
        video_url: '/hero-video.mp4',
        poster_url: '',
      },
      categories,
      dishes,
      master_tags: Array.isArray(masterTags) && masterTags.length > 0 ? masterTags : DEFAULT_MASTER_TAGS,
      dish_images_mode: dishImagesMode,
      menu_tabs: menuTabs,
      menu_tabs_order: menuTabsOrder,
      dish_custom_order_saved: dishCustomOrderSaved,
      buttons: buttons || [],
      menu_disclaimer: LEGAL_CONFIG.MENU_DISCLAIMER,
      seo: seo || {
        title: menuId === 'special' ? 'Special Menu | Amol Veg Resto' : 'Menu | Amol Veg Resto',
        meta_description: 'Pure vegetarian dining at Amol Veg Resto.',
        noindex: menuId === 'special' ? 1 : 0,
      },
    };

    setCached(cacheKey, payload, 15);
    return sendCachedJson(res, payload, { maxAgeSeconds: 0, sMaxAgeSeconds: 5, swrSeconds: 15 });
  } catch (err) {
    console.warn(`[Public API] Database unavailable for /api/public/menu/${menuId}, serving local menu data:`, err.message);
    try {
      const fallbackPath = path.resolve('public/menu/restaurant_menu_data.json');
      if (fs.existsSync(fallbackPath)) {
        const raw = JSON.parse(fs.readFileSync(fallbackPath, 'utf8'));
        return res.json({
          menu: {
            id: menuId,
            title: menuId === 'special' ? 'Special Menu' : 'Menu',
            subtitle: menuId === 'special' ? 'Exclusive Dining Delights' : 'Pure Vegetarian Delights',
            video_url: '/hero-video.mp4',
            poster_url: '',
          },
          categories: (raw.categories || []).map((c) => ({
            ...c,
            group_id: normalizeCategoryGroupId(c.group_id, c.name || c.id),
          })),
          dishes: raw.dishes || [],
          master_tags: DEFAULT_MASTER_TAGS,
          dish_images_mode: ['off', 'selected', 'all'].includes(raw.dish_images_mode) ? raw.dish_images_mode : 'off',
          menu_tabs: DEFAULT_MENU_TABS,
          menu_tabs_order: [...DEFAULT_MENU_TABS_ORDER],
          dish_custom_order_saved: false,
          buttons: [
            { id: 'btn_whatsapp', type: 'whatsapp', label: 'Order via WhatsApp', phone: '+91 72496 64983', bg_color: '#3A2118', hover_color: '#F58220', is_enabled: 1, sort_order: 1 },
            { id: 'btn_waiter', type: 'call_waiter', label: 'Call Waiter', bg_color: '#2A1710', hover_color: '#F58220', is_enabled: 1, sort_order: 2 }
          ],
          menu_disclaimer: LEGAL_CONFIG.MENU_DISCLAIMER,
          seo: {
            title: menuId === 'special' ? 'Special Menu | Amol Veg Resto' : 'Menu | Amol Veg Resto',
            meta_description: 'Pure vegetarian dining at Amol Veg Resto.',
            noindex: menuId === 'special' ? 1 : 0,
          },
        });
      }
    } catch (e) {
      console.error('[Public API] Fallback menu load error:', e);
    }
    return res.status(503).json({ error: 'Menu temporarily unavailable' });
  }
});

// ============================================================================
// 5B. PUBLIC MENU ACTION BUTTONS (/api/public/menu-buttons)
// ============================================================================
router.get('/api/public/menu-buttons', async (req, res) => {
  const cached = getCached('menu_buttons');
  if (cached) {
    return sendCachedJson(res, cached, { maxAgeSeconds: 30, sMaxAgeSeconds: 180, swrSeconds: 86400 });
  }

  try {
    const buttons = await query('SELECT * FROM menu_buttons WHERE is_enabled = 1 ORDER BY sort_order ASC, created_at ASC');
    const payload = buttons || [];
    setCached('menu_buttons', payload, 120);
    return sendCachedJson(res, payload, { maxAgeSeconds: 30, sMaxAgeSeconds: 180, swrSeconds: 86400 });
  } catch (err) {
    console.warn('[Public API] Database error for menu buttons, fallback:', err.message);
    return res.json([
      { id: 'btn_whatsapp', type: 'whatsapp', label: 'Order via WhatsApp', phone: '+91 72496 64983', bg_color: '#3A2118', hover_color: '#F58220', is_enabled: 1, sort_order: 1 },
      { id: 'btn_waiter', type: 'call_waiter', label: 'Call Waiter', bg_color: '#2A1710', hover_color: '#F58220', is_enabled: 1, sort_order: 2 }
    ]);
  }
});

// ============================================================================
// 6. PUBLIC REVIEW CONFIG (/api/public/review-config)
// ============================================================================
router.get('/api/public/review-config', async (req, res, next) => {
  const cached = getCached('review_config');
  if (cached) {
    return sendCachedJson(res, cached, { maxAgeSeconds: 30, sMaxAgeSeconds: 300, swrSeconds: 86400 });
  }

  try {
    const [googleLinkRow] = await query("SELECT value FROM review_settings WHERE key = 'google_review_url'");
    const options = await query('SELECT id, label, positive_only, ai_hint FROM review_options WHERE is_visible = 1 ORDER BY sort_order ASC');

    const payload = {
      googleReviewUrl: googleLinkRow?.value || REVIEW_CONFIG.GOOGLE_REVIEW_URL,
      google_review_url: googleLinkRow?.value || REVIEW_CONFIG.GOOGLE_REVIEW_URL,
      options: options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        positiveOnly: Boolean(opt.positive_only),
        aiHint: opt.ai_hint || '',
      })),
    };

    setCached('review_config', payload, 180);
    return sendCachedJson(res, payload, { maxAgeSeconds: 30, sMaxAgeSeconds: 300, swrSeconds: 86400 });
  } catch (err) {
    console.error('[Public API] Review config fallback to defaults:', err);
    return sendCachedJson(res, {
      googleReviewUrl: REVIEW_CONFIG.GOOGLE_REVIEW_URL,
      options: REVIEW_CONFIG.OPTIONS,
    });
  }
});

// ============================================================================
// 7. PUBLIC REVIEW EVENTS (POST /api/public/review-events)
// ============================================================================
router.post('/api/public/review-events', async (req, res, next) => {
  try {
    const clientIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    if (!checkReviewEventsRateLimit(clientIp)) {
      return res.status(429).json({ error: 'Rate limit reached' });
    }

    const raw = req.body || {};
    const normalized = {
      type: raw.type,
      stars:
        raw.stars === undefined || raw.stars === null || raw.stars === ''
          ? null
          : Number(raw.stars),
      optionIds: Array.isArray(raw.optionIds)
        ? raw.optionIds
        : typeof raw.optionIds === 'string' && raw.optionIds.trim()
          ? raw.optionIds.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
    };

    const parsed = reviewEventSchema.safeParse(normalized);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues?.[0]?.message || 'Invalid review event payload',
      });
    }

    const { type, stars: starNum, optionIds } = parsed.data;
    const ua = req.get('user-agent') || '';
    const { device_type } = parseUserAgent(ua);
    const eventId = `rev_ev_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const safeOptionIds = Array.isArray(optionIds) ? JSON.stringify(optionIds) : null;

    await query(
      'INSERT INTO review_events (id, event_type, stars, option_ids, device_type, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [eventId, type, starNum ?? null, safeOptionIds, device_type, now]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[Public API] Error recording review event:', err);
    return res.status(500).json({ error: 'Failed to record review event' });
  }
});

// ============================================================================
// 8. PUBLIC LEGAL PAGES (/api/public/legal/:id)
// ============================================================================
router.get('/api/public/legal/:id', async (req, res, next) => {
  const { id } = req.params;
  try {
    const pages = await query('SELECT * FROM legal_pages WHERE id = $1', [id]);
    if (pages.length === 0) return res.status(404).json({ error: 'Page not found' });
    return sendCachedJson(res, pages[0], 300);
  } catch (err) {
    console.warn(`[Public API] Database unavailable for /api/public/legal/${id}, serving fallback`);
    const fallback = LEGAL_CONFIG.PAGES[id];
    return sendCachedJson(res, {
      id,
      title: fallback?.title || (id === 'privacy-policy' ? 'Privacy Policy' : 'Terms & Conditions'),
      content_html:
        fallback?.contentHtml ||
        `<p>Welcome to ${LEGAL_CONFIG.BUSINESS.legalName}. For policy inquiries contact ${LEGAL_CONFIG.BUSINESS.contactEmail}.</p>`,
    }, 300);
  }
});

// ============================================================================
// 9. PUBLIC CONTACT INQUIRY SUBMISSION (/api/public/contact)
// ============================================================================
router.post('/api/public/contact', async (req, res) => {
  try {
    const clientIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    if (!checkContactRateLimit(clientIp)) {
      return res.status(429).json({ error: 'Too many inquiries submitted. Please call +91 72496 64983 or try again in a few minutes.' });
    }

    const parsed = contactInquirySchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues?.[0]?.message || 'Please complete all required inquiry fields.' });
    }

    const cleanName = sanitizeHtml(parsed.data.name, { allowedTags: [], allowedAttributes: {} }).trim();
    const cleanPhone = sanitizeHtml(parsed.data.phone, { allowedTags: [], allowedAttributes: {} }).trim();
    const cleanEmail = sanitizeHtml(parsed.data.email || '', { allowedTags: [], allowedAttributes: {} }).trim();
    const cleanMessage = sanitizeHtml(parsed.data.message, { allowedTags: [], allowedAttributes: {} }).trim();

    if (!cleanName || !cleanMessage) {
      return res.status(400).json({ error: 'Please enter valid text for your name and message.' });
    }

    const id = `inq_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO contact_inquiries (id, name, phone, email, message, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [id, cleanName, cleanPhone, cleanEmail || null, cleanMessage, 'new', now]
    );

    return res.status(201).json({
      success: true,
      id,
      message: 'Thank you! Your inquiry has been received by our restaurant team.',
    });
  } catch (err) {
    console.error('[Public API] Failed to save contact inquiry:', err);
    return res.status(500).json({ error: 'Unable to submit inquiry right now. Please call +91 72496 64983.' });
  }
});

export default router;
