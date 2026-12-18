import express from 'express';
import crypto from 'crypto';
import sanitizeHtml from 'sanitize-html';
import { query, withTransaction } from '../../db/connection.js';
import { collectPublicIdsFromJson, deleteUnreferencedAssets } from '../../services/mediaService.js';
import { clearPublicCache } from '../../lib/publicCache.js';
import { isSafeActionUrl, isSafeMediaUrl, parseSchemaBody, SEO_PAGE_NAMES } from './shared.js';
import {
  homeShowcaseContentSchema,
  pureVegBannerContentSchema,
  aboutHeroContentSchema,
  aboutStoryContentSchema,
  navExploreContentSchema,
} from '../../validation/schemas.js';
import {
  DEFAULT_HOME_SHOWCASE,
  DEFAULT_PURE_VEG_BANNER,
  DEFAULT_ABOUT_HERO,
  DEFAULT_ABOUT_STORY,
  DEFAULT_NAV_EXPLORE,
  normalizeHomeShowcase,
  normalizePureVegBanner,
  normalizeAboutHero,
  normalizeAboutStory,
  normalizeNavExplore,
} from '../../../websiteContent.config.js';

const router = express.Router();

const EDITABLE_SECTION_CONFIG = {
  home_showcase: {
    schema: homeShowcaseContentSchema,
    normalize: normalizeHomeShowcase,
    defaults: DEFAULT_HOME_SHOWCASE,
  },
  pure_veg_banner: {
    schema: pureVegBannerContentSchema,
    normalize: normalizePureVegBanner,
    defaults: DEFAULT_PURE_VEG_BANNER,
  },
  about_hero: {
    schema: aboutHeroContentSchema,
    normalize: normalizeAboutHero,
    defaults: DEFAULT_ABOUT_HERO,
  },
  about_story: {
    schema: aboutStoryContentSchema,
    normalize: normalizeAboutStory,
    defaults: DEFAULT_ABOUT_STORY,
  },
  nav_explore: {
    schema: navExploreContentSchema,
    normalize: normalizeNavExplore,
    defaults: DEFAULT_NAV_EXPLORE,
  },
};

function normalizeGalleryCategory(cat) {
  const raw = String(cat || 'food').trim().toLowerCase();
  if (raw === 'ambiance') return 'ambience';
  if (raw === 'events') return 'dining';
  return ['food', 'ambience', 'dining', 'kitchen'].includes(raw) ? raw : 'food';
}

function validateSiteContentUrls(node, pathKey = '') {
  if (typeof node === 'string') {
    const lowerKey = pathKey.toLowerCase();
    const isUrlField =
      lowerKey === 'url' ||
      lowerKey.endsWith('_url') ||
      lowerKey.endsWith('url') ||
      lowerKey.endsWith('link') ||
      lowerKey === 'maps_url';
    if (isUrlField && node.trim() && !isSafeActionUrl(node)) {
      return `Invalid URL protocol for field "${pathKey}".`;
    }
    return null;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const err = validateSiteContentUrls(node[i], `${pathKey}[${i}]`);
      if (err) return err;
    }
    return null;
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const err = validateSiteContentUrls(v, pathKey ? `${pathKey}.${k}` : k);
      if (err) return err;
    }
  }
  return null;
}

// ============================================================================
// POPULAR DISHES (max 12)
// ============================================================================
router.get('/popular-dishes', async (req, res, next) => {
  try {
    const dishes = await query('SELECT * FROM popular_dishes ORDER BY sort_order ASC');
    return res.json(dishes);
  } catch (err) {
    next(err);
  }
});

router.post('/popular-dishes', async (req, res, next) => {
  try {
    const [totalCount] = await query('SELECT COUNT(*) as count FROM popular_dishes');
    if (Number(totalCount?.count ?? 0) >= 12) {
      return res.status(400).json({ error: 'Maximum limit of 12 popular dishes reached.' });
    }

    const {
      title,
      description,
      price,
      image_url,
      image_public_id,
      is_visible = 1,
      sort_order = 0,
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (image_url && !isSafeMediaUrl(image_url)) {
      return res.status(400).json({ error: 'Invalid image URL protocol.' });
    }

    const id = `pop_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO popular_dishes (id, title, description, price, image_url, image_public_id, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
      [
        id,
        String(title).trim(),
        description || '',
        price || '',
        image_url ? String(image_url).trim() : '',
        image_public_id || null,
        is_visible ? 1 : 0,
        Number(sort_order) || 0,
        now,
        now,
      ]
    );
    clearPublicCache('popular_dishes');

    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
});

router.put('/popular-dishes/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE popular_dishes SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
      });
      clearPublicCache('popular_dishes');
    }
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/popular-dishes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM popular_dishes WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Popular dish not found.' });
    }
    const prev = existing[0];

    const { title, description, price, image_url, image_public_id, is_visible, sort_order } =
      req.body || {};

    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({ error: 'Title cannot be empty.' });
    }
    if (image_url !== undefined && image_url !== null && image_url !== '' && !isSafeMediaUrl(image_url)) {
      return res.status(400).json({ error: 'Invalid image URL protocol.' });
    }

    const removedPublicId =
      image_public_id !== undefined && prev.image_public_id && prev.image_public_id !== image_public_id
        ? prev.image_public_id
        : null;

    const now = new Date().toISOString();
    await query(
      'UPDATE popular_dishes SET title = $1, description = $2, price = $3, image_url = $4, image_public_id = $5, is_visible = $6, sort_order = $7, updated_at = $8 WHERE id = $9',
      [
        title !== undefined ? String(title).trim() : prev.title,
        description !== undefined ? description : prev.description,
        price !== undefined ? price : prev.price,
        image_url !== undefined ? (image_url ? String(image_url).trim() : '') : prev.image_url,
        image_public_id !== undefined ? image_public_id : prev.image_public_id,
        is_visible !== undefined ? (is_visible ? 1 : 0) : prev.is_visible,
        sort_order !== undefined ? Number(sort_order) : prev.sort_order,
        now,
        id,
      ]
    );
    if (removedPublicId) await deleteUnreferencedAssets([removedPublicId], 'image');
    clearPublicCache('popular_dishes');

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/popular-dishes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT image_public_id FROM popular_dishes WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Popular dish not found.' });
    }
    const publicId = existing[0].image_public_id;
    await query('DELETE FROM popular_dishes WHERE id = $1', [id]);
    if (publicId) {
      await deleteUnreferencedAssets([publicId], 'image');
    }
    clearPublicCache('popular_dishes');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// GALLERY ITEMS
// ============================================================================
router.get('/gallery', async (req, res, next) => {
  try {
    const items = await query('SELECT * FROM gallery_items ORDER BY sort_order ASC, created_at DESC');
    return res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/gallery', async (req, res, next) => {
  try {
    const {
      url,
      public_id,
      alt_text,
      caption,
      category = 'food',
      aspect = 'standard',
      is_visible = 1,
      sort_order = 0,
    } = req.body || {};

    if (!url || !String(url).trim()) {
      return res.status(400).json({ error: 'Image URL is required' });
    }
    if (!isSafeMediaUrl(url)) {
      return res.status(400).json({ error: 'Invalid image URL protocol.' });
    }
    if (!alt_text || !String(alt_text).trim()) {
      return res.status(400).json({ error: 'Alt text is required for SEO' });
    }

    const id = `gal_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();

    await query(
      'INSERT INTO gallery_items (id, url, public_id, alt_text, caption, category, aspect, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
      [
        id,
        String(url).trim(),
        public_id || null,
        String(alt_text).trim(),
        caption || '',
        normalizeGalleryCategory(category),
        aspect || 'standard',
        is_visible ? 1 : 0,
        Number(sort_order) || 0,
        now,
        now,
      ]
    );
    clearPublicCache('gallery');

    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
});

router.put('/gallery/reorder/batch', async (req, res, next) => {
  try {
    const { items } = req.body || {};
    if (Array.isArray(items) && items.length > 0) {
      await withTransaction(async () => {
        for (const item of items) {
          if (!item?.id) continue;
          await query('UPDATE gallery_items SET sort_order = $1 WHERE id = $2', [
            Number(item.sort_order) || 0,
            item.id,
          ]);
        }
      });
      clearPublicCache('gallery');
    }
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/gallery/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM gallery_items WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }
    const prev = existing[0];

    const { url, public_id, alt_text, caption, category, aspect, is_visible, sort_order } =
      req.body || {};

    if (url !== undefined && (!String(url).trim() || !isSafeMediaUrl(url))) {
      return res.status(400).json({ error: 'Invalid gallery image URL.' });
    }
    if (alt_text !== undefined && !String(alt_text).trim()) {
      return res.status(400).json({ error: 'Alt text cannot be empty.' });
    }

    const removedGalleryPid =
      public_id !== undefined && prev.public_id && prev.public_id !== public_id ? prev.public_id : null;

    const now = new Date().toISOString();
    await query(
      'UPDATE gallery_items SET url = $1, public_id = $2, alt_text = $3, caption = $4, category = $5, aspect = $6, is_visible = $7, sort_order = $8, updated_at = $9 WHERE id = $10',
      [
        url !== undefined ? String(url).trim() : prev.url,
        public_id !== undefined ? public_id : prev.public_id,
        alt_text !== undefined ? String(alt_text).trim() : prev.alt_text,
        caption !== undefined ? caption : prev.caption,
        category !== undefined ? normalizeGalleryCategory(category) : prev.category,
        aspect !== undefined ? aspect : prev.aspect,
        is_visible !== undefined ? (is_visible ? 1 : 0) : prev.is_visible,
        sort_order !== undefined ? Number(sort_order) : prev.sort_order,
        now,
        id,
      ]
    );
    if (removedGalleryPid) await deleteUnreferencedAssets([removedGalleryPid], 'image');
    clearPublicCache('gallery');

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/gallery/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT public_id FROM gallery_items WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }
    const galleryPid = existing[0].public_id;
    await query('DELETE FROM gallery_items WHERE id = $1', [id]);
    if (galleryPid) {
      await deleteUnreferencedAssets([galleryPid], 'image');
    }
    clearPublicCache('gallery');
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// SITE CONTENT, LEGAL PAGES & SEO PAGES
// ============================================================================
router.get('/site-content', async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM site_content');
    const result = {};
    for (const row of rows) {
      try {
        result[row.key] = JSON.parse(row.data);
      } catch {
        result[row.key] = row.data;
      }
    }
    for (const [sectionKey, cfg] of Object.entries(EDITABLE_SECTION_CONFIG)) {
      result[sectionKey] = result[sectionKey] ? cfg.normalize(result[sectionKey]) : cfg.defaults;
    }
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.put('/site-content/:key', async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!key || !/^[a-z0-9_-]{1,50}$/i.test(key)) {
      return res.status(400).json({ error: 'Invalid site content key.' });
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Site content payload must be a JSON object.' });
    }

    let payloadToSave = req.body;
    const sectionConfig = EDITABLE_SECTION_CONFIG[key];
    if (sectionConfig) {
      const parsed = parseSchemaBody(sectionConfig.schema, req.body);
      if (!parsed.ok) {
        return res.status(400).json({ error: parsed.error });
      }
      payloadToSave = sectionConfig.normalize(parsed.data);
    } else {
      const urlError = validateSiteContentUrls(req.body);
      if (urlError) {
        return res.status(400).json({ error: urlError });
      }
    }

    const now = new Date().toISOString();
    const serialized = JSON.stringify(payloadToSave);

    const existing = await query('SELECT key, data FROM site_content WHERE key = $1', [key]);
    const prevPublicIds = new Set();
    if (existing.length > 0 && existing[0].data) {
      try {
        collectPublicIdsFromJson(JSON.parse(existing[0].data), prevPublicIds);
      } catch {
        // Ignore unparseable prior JSON
      }
    }

    if (existing.length === 0) {
      await query('INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2, $3)', [
        key,
        serialized,
        now,
      ]);
    } else {
      await query('UPDATE site_content SET data = $1, updated_at = $2 WHERE key = $3', [
        serialized,
        now,
        key,
      ]);
    }

    const nextPublicIds = collectPublicIdsFromJson(payloadToSave);
    const removedPublicIds = [...prevPublicIds].filter((id) => !nextPublicIds.has(id));
    if (removedPublicIds.length > 0) {
      await deleteUnreferencedAssets(removedPublicIds);
    }

    clearPublicCache('site');

    return res.json({ success: true, data: payloadToSave });
  } catch (err) {
    next(err);
  }
});

router.get('/legal-pages', async (req, res, next) => {
  try {
    const pages = await query('SELECT * FROM legal_pages ORDER BY id ASC');
    return res.json(pages);
  } catch (err) {
    next(err);
  }
});

router.put('/legal-pages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT id FROM legal_pages WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Legal page not found.' });
    }

    const { title, content_html } = req.body || {};
    const sanitizedHtml = sanitizeHtml(content_html || '', {
      allowedTags: [
        'h1',
        'h2',
        'h3',
        'h4',
        'p',
        'b',
        'i',
        'strong',
        'em',
        'ul',
        'ol',
        'li',
        'a',
        'br',
        'hr',
        'blockquote',
      ],
      allowedAttributes: {
        a: ['href', 'target', 'rel'],
      },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    });

    const now = new Date().toISOString();
    await query('UPDATE legal_pages SET title = $1, content_html = $2, updated_at = $3 WHERE id = $4', [
      title || '',
      sanitizedHtml,
      now,
      id,
    ]);
    clearPublicCache('site');

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/seo-pages', async (req, res, next) => {
  try {
    const pages = await query('SELECT * FROM seo_pages ORDER BY id ASC');
    return res.json(
      pages.map((p) => ({
        ...p,
        page_name:
          SEO_PAGE_NAMES[p.id] ||
          p.id.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.put('/seo-pages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT id FROM seo_pages WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'SEO page not found.' });
    }

    const { title, meta_description, og_image_url, noindex } = req.body || {};
    if (og_image_url && !isSafeMediaUrl(og_image_url)) {
      return res.status(400).json({ error: 'Invalid OG image URL protocol.' });
    }
    const now = new Date().toISOString();

    await query(
      'UPDATE seo_pages SET title = $1, meta_description = $2, og_image_url = $3, noindex = $4, updated_at = $5 WHERE id = $6',
      [title || '', meta_description || '', og_image_url || null, noindex ? 1 : 0, now, id]
    );
    clearPublicCache();

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
