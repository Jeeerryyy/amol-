import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec, query, isPostgres } from './connection.js';
import {
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  normalizeCategoryGroupId,
  normalizeMenuTabsOrder,
} from '../../menuTabs.config.js';
import { CATEGORY_V2_DEFINITIONS, DEFAULT_MASTER_INGREDIENTS } from '../data/ingredientsCatalog.js';
import {
  DEFAULT_MASTER_TAGS,
  inferDishAttributes,
} from '../data/tagsCatalog.js';
import { LEGAL_CONFIG } from '../../legal.config.js';
import {
  DEFAULT_HOME_SHOWCASE,
  DEFAULT_PURE_VEG_BANNER,
  DEFAULT_ABOUT_HERO,
  DEFAULT_ABOUT_STORY,
  DEFAULT_NAV_EXPLORE,
} from '../../websiteContent.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SCHEMA_VERSION = '2026-12-18-v10';

function stripSakharPethLocation(text) {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(/sakhar[\s-]*peth\s*\/\s*new paccha peth/gi, 'New Paccha Peth')
    .replace(/\bnear\s+ashok\s+chowk\s+in\s+sakhar[\s-]*peth\b/gi, 'near Ashok Chowk in Solapur')
    .replace(/\bin\s+sakhar[\s-]*peth\s*,\s*solapur\b/gi, 'in Solapur')
    .replace(/\bin\s+sakhar[\s-]*peth\b/gi, 'in Solapur')
    .replace(/\bsakhar[\s-]*peth\s*,\s*solapur\b/gi, 'Solapur')
    .replace(/,\s*sakhar[\s-]*peth\b/gi, '')
    .replace(/\bsakhar[\s-]*peth\s*,/gi, '')
    .replace(/\bsakhar[\s-]*peth(?:'s|’s)?\s*&amp;\s*/gi, '')
    .replace(/\bsakhar[\s-]*peth(?:'s|’s)?\s*/gi, '')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,+/g, ',')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .trim();
}

function extractCloudinaryPublicId(url) {
  const match = String(url || '').match(/\/image\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i);
  return match ? match[1] : null;
}

export async function runMigrations() {
  console.log('[Migrations] Running database table setup & indexes...');

  const ddl = `
    CREATE TABLE IF NOT EXISTS owner (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 1,
      first_attempt BIGINT NOT NULL,
      locked_until BIGINT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_tabs (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      description TEXT DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'utensils',
      kind TEXT NOT NULL DEFAULT 'group',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      group_id TEXT NOT NULL DEFAULT 'main_course',
      image_url TEXT,
      image_public_id TEXT,
      visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      group_name TEXT NOT NULL DEFAULT 'Other',
      is_custom INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS master_tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      hint TEXT DEFAULT '',
      is_custom INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category_id TEXT NOT NULL,
      serving_note TEXT,
      ingredient_note TEXT DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '[]',
      gravy_type TEXT NOT NULL DEFAULT 'none',
      main_ingredient TEXT NOT NULL DEFAULT '',
      price_type TEXT NOT NULL DEFAULT 'single',
      base_price REAL,
      special_price REAL,
      special_price_override REAL,
      tags TEXT,
      spice_level TEXT NOT NULL DEFAULT 'none',
      badges TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_visible INTEGER NOT NULL DEFAULT 1,
      show_image INTEGER NOT NULL DEFAULT 0,
      scope TEXT NOT NULL DEFAULT 'both',
      order_url TEXT,
      video_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS dish_variants (
      id TEXT PRIMARY KEY,
      dish_id TEXT NOT NULL,
      label TEXT NOT NULL,
      base_price REAL NOT NULL,
      special_price REAL,
      special_price_override REAL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dish_images (
      id TEXT PRIMARY KEY,
      dish_id TEXT NOT NULL,
      public_id TEXT,
      url TEXT NOT NULL,
      width INTEGER,
      height INTEGER,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_cover INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menus (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT,
      video_url TEXT,
      video_public_id TEXT,
      poster_url TEXT,
      poster_public_id TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS qr_codes (
      id TEXT PRIMARY KEY,
      slug TEXT,
      label TEXT NOT NULL,
      destination TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      qr_id TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      device_type TEXT NOT NULL,
      os TEXT NOT NULL,
      browser TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS popular_dishes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      price TEXT NOT NULL,
      image_url TEXT,
      image_public_id TEXT,
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      public_id TEXT,
      alt_text TEXT NOT NULL,
      caption TEXT,
      category TEXT NOT NULL DEFAULT 'food',
      aspect TEXT NOT NULL DEFAULT 'standard',
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS legal_pages (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content_html TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS seo_pages (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      og_image_url TEXT,
      noindex INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_options (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      positive_only INTEGER NOT NULL DEFAULT 0,
      ai_hint TEXT,
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      stars INTEGER,
      option_ids TEXT,
      device_type TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_buttons (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'custom',
      label TEXT NOT NULL,
      url TEXT,
      phone TEXT,
      bg_color TEXT NOT NULL DEFAULT '#3A2118',
      hover_color TEXT NOT NULL DEFAULT '#F58220',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage (
      key TEXT PRIMARY KEY,
      minute_start BIGINT NOT NULL,
      minute_count INTEGER NOT NULL DEFAULT 0,
      day_start BIGINT NOT NULL,
      day_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_menu_buttons_sort ON menu_buttons(is_enabled, sort_order);
    CREATE INDEX IF NOT EXISTS idx_ingredients_group_sort ON ingredients(group_name, sort_order, name);
    CREATE INDEX IF NOT EXISTS idx_master_tags_sort ON master_tags(is_custom, sort_order, name);
    CREATE INDEX IF NOT EXISTS idx_ai_usage_day ON ai_usage(day_start);
    CREATE INDEX IF NOT EXISTS idx_contact_inquiries_created ON contact_inquiries(created_at);

    CREATE INDEX IF NOT EXISTS idx_scans_qr_created ON scans(qr_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at);
    CREATE INDEX IF NOT EXISTS idx_review_events_created ON review_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_dishes_category_order ON dishes(category_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_dishes_scope_visible ON dishes(scope, is_visible);
    CREATE INDEX IF NOT EXISTS idx_dishes_category_available ON dishes(category_id, is_available, is_visible);
    CREATE INDEX IF NOT EXISTS idx_dishes_deleted_visible ON dishes(deleted_at, is_visible, sort_order);
    CREATE INDEX IF NOT EXISTS idx_categories_order ON categories(sort_order);
    CREATE INDEX IF NOT EXISTS idx_gallery_items_visible_sort ON gallery_items(is_visible, sort_order, created_at);
    CREATE INDEX IF NOT EXISTS idx_popular_dishes_visible ON popular_dishes(is_visible, sort_order);
    CREATE INDEX IF NOT EXISTS idx_dish_images_dish ON dish_images(dish_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_dish_variants_dish ON dish_variants(dish_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  `;

  await exec(ddl);

  // Migration: Add slug column to qr_codes if missing (dual-engine safe)
  try {
    let hasSlug = false;
    if (isPostgres) {
      const pgCols = await query(
        "SELECT column_name FROM information_schema.columns WHERE table_name = 'qr_codes' AND column_name = 'slug'"
      );
      hasSlug = pgCols.length > 0;
    } else {
      const cols = await query('PRAGMA table_info(qr_codes)');
      hasSlug = cols.some((c) => c.name === 'slug');
    }

    if (!hasSlug) {
      await query('ALTER TABLE qr_codes ADD COLUMN slug TEXT');
      await query('UPDATE qr_codes SET slug = id WHERE slug IS NULL');
      await query('CREATE UNIQUE INDEX IF NOT EXISTS idx_qr_codes_slug ON qr_codes(slug)');
      console.log('[Migrations] Added slug column to qr_codes table.');
    }
  } catch (err) {
    console.warn('[Migrations] Note on qr_codes.slug migration:', err.message);
  }

  // Migration: Ensure dishes.order_url, video_url, ingredients, ingredient_note, show_image, gravy_type, and main_ingredient exist on legacy DBs
  try {
    const existingCols = isPostgres
      ? (
          await query(
            "SELECT column_name AS name FROM information_schema.columns WHERE table_name = 'dishes' AND column_name IN ('order_url', 'video_url', 'ingredients', 'ingredient_note', 'show_image', 'gravy_type', 'main_ingredient')"
          )
        ).map((c) => c.name)
      : (await query('PRAGMA table_info(dishes)')).map((c) => c.name);

    if (!existingCols.includes('order_url')) {
      await query('ALTER TABLE dishes ADD COLUMN order_url TEXT');
    }
    if (!existingCols.includes('video_url')) {
      await query('ALTER TABLE dishes ADD COLUMN video_url TEXT');
    }
    if (!existingCols.includes('ingredients')) {
      await query("ALTER TABLE dishes ADD COLUMN ingredients TEXT NOT NULL DEFAULT '[]'");
    }
    if (!existingCols.includes('ingredient_note')) {
      await query("ALTER TABLE dishes ADD COLUMN ingredient_note TEXT DEFAULT ''");
    }
    if (!existingCols.includes('show_image')) {
      await query('ALTER TABLE dishes ADD COLUMN show_image INTEGER NOT NULL DEFAULT 0');
    }
    if (!existingCols.includes('gravy_type')) {
      await query("ALTER TABLE dishes ADD COLUMN gravy_type TEXT NOT NULL DEFAULT 'none'");
    }
    if (!existingCols.includes('main_ingredient')) {
      await query("ALTER TABLE dishes ADD COLUMN main_ingredient TEXT NOT NULL DEFAULT ''");
    }
  } catch (err) {
    console.warn('[Migrations] Note on dishes column migration:', err.message);
  }

  // Migration: Ensure default dish_images_mode and menu_tabs_order settings exist
  try {
    const existingSetting = await query("SELECT key FROM settings WHERE key = 'dish_images_mode'");
    if (existingSetting.length === 0) {
      await query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('dish_images_mode', 'off', $1) ON CONFLICT DO NOTHING",
        [new Date().toISOString()]
      );
    }
  } catch (err) {
    console.warn('[Migrations] Note on dish_images_mode seed:', err.message);
  }

  try {
    const existingTabsSetting = await query("SELECT key FROM settings WHERE key = 'menu_tabs_order'");
    if (existingTabsSetting.length === 0) {
      await query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_order', $1, $2) ON CONFLICT DO NOTHING",
        [JSON.stringify(DEFAULT_MENU_TABS_ORDER), new Date().toISOString()]
      );
    }
  } catch (err) {
    console.warn('[Migrations] Note on menu_tabs_order seed:', err.message);
  }

  // Migration: Ensure categories.image_url, image_public_id, and group_id exist on legacy DBs
  try {
    const catCols = isPostgres
      ? (
          await query(
            "SELECT column_name AS name FROM information_schema.columns WHERE table_name = 'categories' AND column_name IN ('image_url', 'image_public_id', 'group_id')"
          )
        ).map((c) => c.name)
      : (await query('PRAGMA table_info(categories)')).map((c) => c.name);

    if (!catCols.includes('image_url')) {
      await query('ALTER TABLE categories ADD COLUMN image_url TEXT');
    }
    if (!catCols.includes('image_public_id')) {
      await query('ALTER TABLE categories ADD COLUMN image_public_id TEXT');
    }
    if (!catCols.includes('group_id')) {
      await query("ALTER TABLE categories ADD COLUMN group_id TEXT NOT NULL DEFAULT 'main_course'");
    }
  } catch (err) {
    console.warn('[Migrations] Note on categories image/group column migration:', err.message);
  }

  // Migration: Seed master ingredients catalog idempotently
  try {
    const ingCountRows = await query('SELECT COUNT(*) AS count FROM ingredients');
    if (Number(ingCountRows?.[0]?.count || 0) === 0 && DEFAULT_MASTER_INGREDIENTS.length > 0) {
      const nowIso = new Date().toISOString();
      for (let i = 0; i < DEFAULT_MASTER_INGREDIENTS.length; i += 50) {
        const chunk = DEFAULT_MASTER_INGREDIENTS.slice(i, i + 50);
        const params = [];
        const tuples = chunk.map((ing) => {
          params.push(ing.id, ing.name, ing.group_name, 0, ing.sort_order, nowIso);
          const b = params.length;
          return `($${b - 5}, $${b - 4}, $${b - 3}, $${b - 2}, $${b - 1}, $${b})`;
        });
        await query(
          `INSERT INTO ingredients (id, name, group_name, is_custom, sort_order, created_at) VALUES ${tuples.join(', ')} ON CONFLICT DO NOTHING`,
          params
        );
      }
      console.log(`[Migrations] Seeded ${DEFAULT_MASTER_INGREDIENTS.length} master ingredients.`);
    }
  } catch (err) {
    console.warn('[Migrations] Note on master ingredients seed:', err.message);
  }

  // Migration: Clean legacy TODO draft banner from seeded legal_pages (PG + SQLite compatible)
  try {
    await query(
      "UPDATE legal_pages SET content_html = REPLACE(content_html, '<p><strong>TODO: replace with reviewed legal text.</strong></p>', '') WHERE content_html LIKE '%TODO: replace with reviewed legal text.%'"
    );
  } catch (err) {
    console.warn('[Migrations] Note on legal_pages cleanup:', err.message);
  }

  // Migration: replace known seeded stock gallery photos with real local assets
  try {
    const seededGalleryPhotos = [
      ['gal-1', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp', 'Crispy Chilli Paneer', 'Fresh cottage cheese tossed with bell peppers and a spicy garlic sauce.'],
      ['gal-2', '/images/hero-storefront.jpg', 'Amol Veg Resto Storefront', 'Our pure vegetarian restaurant in Solapur.'],
      ['gal-3', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp', 'Paneer Butter Masala', 'Rich tomato, butter and cashew gravy finished with fresh cream.'],
      ['gal-4', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp', 'Solapuri Shev Bhaji', 'Authentic Solapur spicy red gravy topped with crisp gram flour sev.'],
      ['gal-5', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp', 'Special Veg Thali', 'A complete vegetarian feast with rotis, seasonal curries, dal and rice.'],
      ['gal-6', '/images/hero-dish-card.jpg', 'Fresh Vegetarian Spread', 'A table spread of freshly prepared pure vegetarian dishes.'],
      ['gal-7', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408443/amol-veg-resto/dishes/tandoori-roti-naan/butter-tandoori-roti.webp', 'Butter Tandoori Roti', 'Fresh roti baked to order in our tandoor and finished with butter.'],
    ];
    for (const [id, url, alt, caption] of seededGalleryPhotos) {
      const publicId = extractCloudinaryPublicId(url);
      await query(
        "UPDATE gallery_items SET url = ?, public_id = ?, alt_text = ?, caption = ?, updated_at = ? WHERE id = ? AND (url LIKE 'https://images.unsplash.com/%' OR url = '' OR url IS NULL OR url LIKE '/images/dishes/%')",
        [url, publicId, alt, caption, new Date().toISOString(), id]
      );
    }
    await query(
      "UPDATE gallery_items SET category = 'ambience', updated_at = ? WHERE id = 'gal-2' AND category IN ('ambiance', 'ambience')",
      [new Date().toISOString()]
    );
  } catch (err) {
    console.warn('[Migrations] Note on gallery seed migration:', err.message);
  }

  // Migration: repair seeded popular dish image paths, gallery categories, video URLs, and invalid price strings
  try {
    const nowIso = new Date().toISOString();
    await query(
      "UPDATE menus SET video_url = '/hero-video.mp4', updated_at = ? WHERE video_url = '/menu/hero-video.mp4'",
      [nowIso]
    );
    await query(
      "UPDATE gallery_items SET category = 'ambience', updated_at = ? WHERE category = 'ambiance'",
      [nowIso]
    );
    await query(
      "UPDATE gallery_items SET category = 'dining', updated_at = ? WHERE category = 'events'",
      [nowIso]
    );
    const popularRenames = [
      ['/images/dishes/popular/dish-1.jpg', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp'],
      ['/images/dishes/popular/dish-1.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp'],
      ['/images/dishes/popular/crispy-chilli-paneer.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp'],
      ['/images/dishes/popular/dish-2.jpg', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp'],
      ['/images/dishes/popular/dish-2.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp'],
      ['/images/dishes/popular/paneer-butter-masala.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp'],
      ['/images/dishes/popular/dish-3.jpg', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp'],
      ['/images/dishes/popular/dish-3.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp'],
      ['/images/dishes/popular/solapuri-shev-bhaji.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp'],
      ['/images/dishes/popular/dish-4.jpg', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp'],
      ['/images/dishes/popular/dish-4.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp'],
      ['/images/dishes/popular/special-veg-thali.webp', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp'],
    ];
    for (const [oldUrl, nextUrl] of popularRenames) {
      await query(
        'UPDATE popular_dishes SET image_url = ?, image_public_id = ?, updated_at = ? WHERE image_url = ?',
        [nextUrl, extractCloudinaryPublicId(nextUrl), nowIso, oldUrl]
      );
    }
    const popularById = [
      ['pop-1', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp'],
      ['pop-2', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp'],
      ['pop-3', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp'],
      ['pop-4', 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp'],
    ];
    for (const [popId, cloudUrl] of popularById) {
      await query(
        "UPDATE popular_dishes SET image_url = ?, image_public_id = ?, updated_at = ? WHERE id = ? AND (image_url IS NULL OR TRIM(image_url) = '' OR image_url LIKE '%placeholder%')",
        [cloudUrl, extractCloudinaryPublicId(cloudUrl), nowIso, popId]
      );
    }

    const invalidPopular = await query(
      "SELECT id, title, price FROM popular_dishes WHERE price LIKE '%undefined%' OR price LIKE '%NaN%' OR price LIKE '%null%'"
    );
    for (const pop of invalidPopular) {
      const dishes = await query(
        'SELECT base_price, price_type FROM dishes WHERE name = ? AND deleted_at IS NULL ORDER BY sort_order ASC LIMIT 1',
        [pop.title]
      );
      if (!dishes.length) continue;
      let amount = Number(dishes[0].base_price);
      if (dishes[0].price_type === 'variants') {
        const variants = await query(
          'SELECT base_price FROM dish_variants WHERE dish_id = (SELECT id FROM dishes WHERE name = ? AND deleted_at IS NULL LIMIT 1) ORDER BY sort_order ASC LIMIT 1',
          [pop.title]
        );
        amount = Number(variants[0]?.base_price);
      }
      if (!Number.isFinite(amount) || amount <= 0) continue;
      await query(
        'UPDATE popular_dishes SET price = ?, updated_at = ? WHERE id = ?',
        [`\u20B9${amount}`, nowIso, pop.id]
      );
    }
  } catch (err) {
    console.warn('[Migrations] Note on popular dish data cleanup:', err.message);
  }

  // Migration: Backfill placeholder or legacy local dish_images URLs with verified Cloudinary URLs
  try {
    const menuDataFile = path.resolve(__dirname, '../../public/menu/restaurant_menu_data.json');
    if (fs.existsSync(menuDataFile)) {
      const rawJson = JSON.parse(fs.readFileSync(menuDataFile, 'utf8'));
      const byDishId = new Map();
      const byDishName = new Map();
      for (const item of rawJson.dishes || []) {
        const cloudUrl = item.images?.[0];
        if (!cloudUrl) continue;
        const dishId = typeof item.id === 'number' ? `dish_${item.id}` : String(item.id || '');
        if (dishId) byDishId.set(dishId, { url: cloudUrl, publicId: item.image_public_id || extractCloudinaryPublicId(cloudUrl) });
        if (item.name) byDishName.set(String(item.name).trim().toLowerCase(), { url: cloudUrl, publicId: item.image_public_id || extractCloudinaryPublicId(cloudUrl) });
      }

      const [existingDishes, existingImages] = await Promise.all([
        query('SELECT id, name FROM dishes WHERE deleted_at IS NULL'),
        query('SELECT id, dish_id, url FROM dish_images'),
      ]);

      const dishNameById = new Map(existingDishes.map((d) => [d.id, String(d.name || '').trim().toLowerCase()]));
      const dishHasAnyImg = new Set(existingImages.map((img) => img.dish_id));
      const nowIso = new Date().toISOString();

      const updates = [];
      for (const img of existingImages) {
        const currentUrl = String(img.url || '').trim();
        const needsBackfill = !currentUrl || currentUrl.includes('placeholder') || currentUrl.startsWith('/images/dishes/');
        if (!needsBackfill) continue;
        const resolved = byDishId.get(img.dish_id) || byDishName.get(dishNameById.get(img.dish_id) || '');
        if (resolved && resolved.url !== currentUrl) {
          updates.push([img.id, resolved.url, resolved.publicId]);
        }
      }

      if (updates.length > 0) {
        if (isPostgres) {
          for (let i = 0; i < updates.length; i += 60) {
            const chunk = updates.slice(i, i + 60);
            const params = [];
            const tuples = chunk.map(([id, url, pubId]) => {
              params.push(id, url, pubId);
              const base = params.length;
              return `($${base - 2}, $${base - 1}, $${base})`;
            });
            await query(
              `UPDATE dish_images AS di SET url = v.url, public_id = v.public_id FROM (VALUES ${tuples.join(', ')}) AS v(id, url, public_id) WHERE di.id = v.id`,
              params
            );
          }
        } else {
          for (const [id, url, pubId] of updates) {
            await query('UPDATE dish_images SET url = ?, public_id = ? WHERE id = ?', [url, pubId, id]);
          }
        }
        console.log(`[Migrations] Backfilled ${updates.length} dish_images entries with Cloudinary URLs.`);
      }

      const inserts = [];
      for (const d of existingDishes) {
        if (dishHasAnyImg.has(d.id)) continue;
        const resolved = byDishId.get(d.id) || byDishName.get(String(d.name || '').trim().toLowerCase());
        if (resolved) {
          inserts.push([`${d.id}_img_0`, d.id, resolved.publicId, resolved.url, 0, 1, nowIso]);
        }
      }
      if (inserts.length > 0) {
        for (let i = 0; i < inserts.length; i += 60) {
          const chunk = inserts.slice(i, i + 60);
          const params = [];
          const tuples = chunk.map((row) => {
            const ph = row.map((val) => {
              params.push(val);
              return `$${params.length}`;
            });
            return `(${ph.join(', ')})`;
          });
          await query(
            `INSERT INTO dish_images (id, dish_id, public_id, url, sort_order, is_cover, created_at) VALUES ${tuples.join(', ')} ON CONFLICT (id) DO NOTHING`,
            params
          );
        }
        console.log(`[Migrations] Inserted ${inserts.length} missing dish_images cover rows from Cloudinary catalog.`);
      }
    }
  } catch (err) {
    console.warn('[Migrations] Note on dish_images Cloudinary backfill:', err.message);
  }

  // Migration: Seed master tags catalog idempotently
  try {
    const tagCountRows = await query('SELECT COUNT(*) AS count FROM master_tags');
    if (Number(tagCountRows?.[0]?.count || 0) === 0 && DEFAULT_MASTER_TAGS.length > 0) {
      const nowIso = new Date().toISOString();
      const params = [];
      const tuples = DEFAULT_MASTER_TAGS.map((tag) => {
        params.push(tag.id, tag.name, tag.hint || '', 0, tag.sort_order, nowIso);
        const b = params.length;
        return `($${b - 5}, $${b - 4}, $${b - 3}, $${b - 2}, $${b - 1}, $${b})`;
      });
      await query(
        `INSERT INTO master_tags (id, name, hint, is_custom, sort_order, created_at) VALUES ${tuples.join(', ')} ON CONFLICT DO NOTHING`,
        params
      );
      console.log(`[Migrations] Seeded ${DEFAULT_MASTER_TAGS.length} master tags.`);
    }
  } catch (err) {
    console.warn('[Migrations] Note on master tags seed:', err.message);
  }

  // Migration: Backfill gravy_type, spice_level, main_ingredient, and normalized tags on existing dishes
  try {
    const existingDishes = await query(
      "SELECT id, name, category_id, ingredients, tags, spice_level, gravy_type, main_ingredient FROM dishes WHERE deleted_at IS NULL AND (main_ingredient = '' OR main_ingredient IS NULL)"
    );
    if (existingDishes.length > 0) {
      let jsonById = new Map();
      let jsonByName = new Map();
      const menuDataFile = path.resolve(__dirname, '../../public/menu/restaurant_menu_data.json');
      if (fs.existsSync(menuDataFile)) {
        const rawJson = JSON.parse(fs.readFileSync(menuDataFile, 'utf8'));
        for (const item of rawJson.dishes || []) {
          const dId = typeof item.id === 'number' ? `dish_${item.id}` : String(item.id || '');
          if (dId) jsonById.set(dId, item);
          if (item.name) jsonByName.set(String(item.name).trim().toLowerCase(), item);
        }
      }

      const nowIso = new Date().toISOString();
      const updates = [];
      for (const row of existingDishes) {
        const matched = jsonById.get(row.id) || jsonByName.get(String(row.name || '').trim().toLowerCase());
        let parsedIngredients = [];
        try {
          parsedIngredients = Array.isArray(row.ingredients) ? row.ingredients : JSON.parse(row.ingredients || '[]');
        } catch {
          parsedIngredients = [];
        }
        let parsedTags = [];
        try {
          parsedTags = Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags || '[]');
        } catch {
          parsedTags = [];
        }
        const computed = matched
          ? {
              gravy_type: matched.gravy_type || 'none',
              spice_level: matched.spice_level || 'none',
              main_ingredient: matched.main_ingredient || '',
              tags: Array.isArray(matched.tags) ? matched.tags : [],
            }
          : inferDishAttributes({
              name: row.name,
              category_id: row.category_id,
              ingredients: parsedIngredients,
              tags: parsedTags,
              spice_level: row.spice_level,
            });
        updates.push([
          row.id,
          computed.gravy_type,
          computed.spice_level,
          computed.main_ingredient,
          JSON.stringify(computed.tags),
          nowIso,
        ]);
      }

      if (isPostgres) {
        for (let i = 0; i < updates.length; i += 60) {
          const chunk = updates.slice(i, i + 60);
          const params = [];
          const tuples = chunk.map(([id, gravy, spice, mainIng, tagsJson, ts]) => {
            params.push(id, gravy, spice, mainIng, tagsJson, ts);
            const b = params.length;
            return `($${b - 5}, $${b - 4}, $${b - 3}, $${b - 2}, $${b - 1}, $${b})`;
          });
          await query(
            `UPDATE dishes AS d SET gravy_type = v.gravy_type, spice_level = v.spice_level, main_ingredient = v.main_ingredient, tags = v.tags, updated_at = v.updated_at FROM (VALUES ${tuples.join(', ')}) AS v(id, gravy_type, spice_level, main_ingredient, tags, updated_at) WHERE d.id = v.id`,
            params
          );
        }
      } else {
        for (const [id, gravy, spice, mainIng, tagsJson, ts] of updates) {
          await query(
            'UPDATE dishes SET gravy_type = ?, spice_level = ?, main_ingredient = ?, tags = ?, updated_at = ? WHERE id = ?',
            [gravy, spice, mainIng, tagsJson, ts, id]
          );
        }
      }
      console.log(`[Migrations] Backfilled filter attributes & tags on ${updates.length} dishes.`);
    }
  } catch (err) {
    console.warn('[Migrations] Note on dish attribute backfill:', err.message);
  }

  // Migration: Replace legacy green WhatsApp button color with logo Maroon-Brown theme
  try {
    await query(
      "UPDATE menu_buttons SET bg_color = '#3A2118', hover_color = '#F58220', updated_at = $1 WHERE bg_color IN ('#1E7B46', '#1e7b46', '#1B3B2B', '#142D21')",
      [new Date().toISOString()]
    );
  } catch (err) {
    console.warn('[Migrations] Note on menu_buttons color migration:', err.message);
  }

  // Migration v4: Reorganize categories, tab groups, alphabetical dish order & legacy v1/v2 cleanup (skipped once v7 sync is active)
  try {
    const existingCats = await query('SELECT id, name, group_id, image_url, image_public_id FROM categories');
    const reorgFlagRows = await query("SELECT value FROM settings WHERE key = 'menu_v4_reorg_done' LIMIT 1");
    const v7FlagRows = await query("SELECT value FROM settings WHERE key = 'menu_v7_catalog_sync_done' LIMIT 1");
    const alreadyReorged =
      reorgFlagRows?.[0]?.value === '1' ||
      v7FlagRows?.[0]?.value === '1' ||
      existingCats.some((c) => c.id === 'panjabi-dishes' || c.id === 'grill-sandwich');

    if (existingCats.length > 0 && !alreadyReorged) {
      const nowIso = new Date().toISOString();
      const catMetaById = new Map(existingCats.map((c) => [c.id, c]));

      // 1. Ensure all 23 canonical categories exist with accurate name & group_id (preserving admin custom images)
      for (const catDef of CATEGORY_V2_DEFINITIONS) {
        if (!catMetaById.has(catDef.id)) {
          await query(
            'INSERT INTO categories (id, name, description, group_id, image_url, image_public_id, visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT DO NOTHING',
            [
              catDef.id,
              catDef.name,
              catDef.description || '',
              catDef.group_id,
              catDef.image_url,
              catDef.image_public_id || null,
              1,
              catDef.sort_order,
              nowIso,
              nowIso,
            ]
          );
        } else {
          const existing = catMetaById.get(catDef.id);
          const nextName =
            catDef.id === 'raita' && existing.name === 'Boondi Raita' ? 'Raita' : existing.name || catDef.name;
          const nextImg = existing.image_url || catDef.image_url;
          const nextPub = existing.image_url ? (existing.image_public_id || null) : (catDef.image_public_id || null);
          await query(
            'UPDATE categories SET name = $1, group_id = $2, image_url = $3, image_public_id = $4, updated_at = $5 WHERE id = $6',
            [nextName, catDef.group_id, nextImg, nextPub, nowIso, catDef.id]
          );
        }
      }

      // Normalize group_id for any custom admin-added categories
      const canonicalIds = new Set(CATEGORY_V2_DEFINITIONS.map((c) => c.id));
      for (const cat of existingCats) {
        if (canonicalIds.has(cat.id)) continue;
        const resolvedGroup = normalizeCategoryGroupId(cat.group_id, cat.name || cat.id);
        await query('UPDATE categories SET group_id = $1, updated_at = $2 WHERE id = $3', [
          resolvedGroup,
          nowIso,
          cat.id,
        ]);
      }

      // Preserve legacy boondi-raita custom image on renamed raita category if admin uploaded one
      const oldBoondiRaita = catMetaById.get('boondi-raita');
      if (oldBoondiRaita?.image_url) {
        await query(
          "UPDATE categories SET image_url = $1, image_public_id = $2, updated_at = $3 WHERE id = 'raita'",
          [oldBoondiRaita.image_url, oldBoondiRaita.image_public_id || null, nowIso]
        );
      }

      // 2. Move dishes cleanly across merged/new categories (handles both v1 and v2 schemas safely)
      await query(
        "UPDATE dishes SET category_id = 'grill-sandwiches', updated_at = $1 WHERE category_id = 'grill-sandwich'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'burgers', updated_at = $1 WHERE category_id = 'burger'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'soups', updated_at = $1 WHERE category_id = 'soup'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'chinese-starters', updated_at = $1 WHERE category_id = 'chinese'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'main-course', updated_at = $1 WHERE category_id = 'punjabi-dishes'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'amol-veg-special', updated_at = $1 WHERE category_id = 'amol-special-dishes'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'paneer-starters', updated_at = $1 WHERE category_id = 'tandoori-starters'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'beverages', updated_at = $1 WHERE category_id IN ('cold-coffee', 'milkshake', 'milk-shake', 'drinks')",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'beverages', updated_at = $1 WHERE category_id = 'ice-cream---cold-drinks' AND LOWER(name) LIKE '%drink%'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'ice-cream', updated_at = $1 WHERE category_id = 'ice-cream---cold-drinks'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'salads', updated_at = $1 WHERE LOWER(name) LIKE '%salad%'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'raita', updated_at = $1 WHERE category_id = 'boondi-raita' AND LOWER(name) NOT LIKE '%salad%'",
        [nowIso]
      );
      await query(
        `UPDATE dishes SET category_id = 'parathas', updated_at = $1
         WHERE LOWER(name) IN (
           'aloo paratha', 'methi paratha', 'masala bhakri', 'masala kulcha',
           'tava paratha', 'butter tava paratha', 'laccha paratha', 'butter laccha paratha',
           'paneer stuff paratha'
         )`,
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'roti-naan', updated_at = $1 WHERE category_id IN ('bhartiya-roti', 'tandoori-roti---naan')",
        [nowIso]
      );
      await query(
        `UPDATE dishes SET category_id = 'paneer-starters', updated_at = $1
         WHERE category_id IN ('masala-papad', 'starters')
           AND LOWER(name) IN ('harabhara kabab', 'aloo tikki', 'methi aloo tikki', 'paneer pakoda', 'cheese pakoda')`,
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'masala-papad', updated_at = $1 WHERE category_id = 'starters'",
        [nowIso]
      );
      await query(
        "UPDATE dishes SET category_id = 'biryani', updated_at = $1 WHERE category_id = 'rice' AND LOWER(name) LIKE '%biryani%'",
        [nowIso]
      );
      await query(
        `UPDATE dishes SET category_id = 'chinese-rice', updated_at = $1
         WHERE category_id = 'rice'
           AND (
             LOWER(name) IN (
               'amol special rice', 'veg fried rice', 'veg triple rice',
               'shezwan fried rice', 'shezwan triple rice', 'mushroom fried rice',
               'babycorn fried rice', 'paneer fried rice', 'hongkong fried rice',
               'singapuri fried rice', 'onion chilly fried rice', 'garlic fried rice',
               'combination fried rice'
             )
             OR LOWER(name) LIKE '%fried rice%'
             OR LOWER(name) LIKE '%triple rice%'
             OR LOWER(name) LIKE '%schezwan%'
             OR LOWER(name) LIKE '%shezwan%'
             OR LOWER(name) LIKE '%hongkong%'
             OR LOWER(name) LIKE '%singapuri%'
           )`,
        [nowIso]
      );

      // Update Indian Rice placeholder if it still holds the fried-rice illustration (moved to chinese-rice)
      await query(
        `UPDATE categories SET image_url = '/images/dish-placeholder.svg', image_public_id = NULL, updated_at = $1
         WHERE id = 'rice' AND image_url LIKE '%amol-v2-fried-rice%'`,
        [nowIso]
      );

      // Remove empty legacy categories replaced by v2/v4 canonical structure
      await query(
        `DELETE FROM categories
         WHERE id IN (
           'cold-coffee', 'milkshake', 'milk-shake', 'drinks', 'boondi-raita',
           'grill-sandwich', 'burger', 'soup', 'starters', 'tandoori-starters',
           'chinese', 'punjabi-dishes', 'amol-special-dishes', 'bhartiya-roti',
           'tandoori-roti---naan', 'ice-cream---cold-drinks'
         )
           AND NOT EXISTS (SELECT 1 FROM dishes WHERE dishes.category_id = categories.id AND dishes.deleted_at IS NULL)`
      );

      // 3. Upgrade untouched default menu_tabs_order to Main Course -> Starter -> Fast Food -> All
      const [tabsCustomRow] = await query("SELECT value FROM settings WHERE key = 'menu_tabs_custom_order_saved' LIMIT 1");
      if (tabsCustomRow?.value !== '1') {
        const [tabsOrderRow] = await query("SELECT value FROM settings WHERE key = 'menu_tabs_order' LIMIT 1");
        const curTabs = normalizeMenuTabsOrder(tabsOrderRow?.value);
        const isLegacyDefault =
          !tabsOrderRow?.value ||
          JSON.stringify(curTabs) === JSON.stringify(['all', 'fast_food', 'starters', 'main_course']);
        if (isLegacyDefault) {
          await query(
            "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_order', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
            [JSON.stringify(DEFAULT_MENU_TABS_ORDER), nowIso]
          );
        }
      }

      // 4. Apply logical sort_order to categories unless admin already saved a custom category order
      const [customCatRow] = await query("SELECT value FROM settings WHERE key = 'category_custom_order_saved' LIMIT 1");
      if (customCatRow?.value !== '1') {
        for (const catDef of CATEGORY_V2_DEFINITIONS) {
          await query('UPDATE categories SET sort_order = $1, updated_at = $2 WHERE id = $3', [
            catDef.sort_order,
            nowIso,
            catDef.id,
          ]);
        }
      }

      // 5. Sort dishes alphabetically per category unless admin already saved a custom dish order
      const [customDishRow] = await query("SELECT value FROM settings WHERE key = 'dish_custom_order_saved' LIMIT 1");
      if (customDishRow?.value !== '1') {
        const orderedCats = await query('SELECT id FROM categories ORDER BY sort_order ASC');
        const allDishRows = await query('SELECT id, name, category_id FROM dishes WHERE deleted_at IS NULL');
        const byCat = new Map();
        for (const row of allDishRows) {
          const cid = row.category_id || '';
          if (!byCat.has(cid)) byCat.set(cid, []);
          byCat.get(cid).push(row);
        }
        let seq = 1;
        for (const catRow of orderedCats) {
          const rows = byCat.get(catRow.id) || [];
          rows.sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' })
          );
          for (const r of rows) {
            await query('UPDATE dishes SET sort_order = $1 WHERE id = $2', [seq++, r.id]);
          }
          byCat.delete(catRow.id);
        }
        for (const rows of byCat.values()) {
          rows.sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' })
          );
          for (const r of rows) {
            await query('UPDATE dishes SET sort_order = $1 WHERE id = $2', [seq++, r.id]);
          }
        }
      }

      await query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('menu_v4_reorg_done', '1', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
        [nowIso]
      );
      console.log('[Migrations] Applied menu v4 category, tab group & alphabetical dish reorganization.');
    }
  } catch (err) {
    console.warn('[Migrations] Note on menu v4 reorg migration:', err.message);
  }

  // Migration: Ensure menu_tabs table is populated from active order/catalog if empty
  try {
    const tabCountRows = await query('SELECT COUNT(*) AS count FROM menu_tabs');
    if (Number(tabCountRows?.[0]?.count || 0) === 0 && DEFAULT_MENU_TABS.length > 0) {
      const [tabsOrderRow] = await query("SELECT value FROM settings WHERE key = 'menu_tabs_order' LIMIT 1");
      const targetOrder = normalizeMenuTabsOrder(tabsOrderRow?.value);
      const rankById = new Map(targetOrder.map((id, idx) => [id, idx + 1]));
      const orderedDefaults = [...DEFAULT_MENU_TABS].sort(
        (a, b) => (rankById.get(a.id) ?? 99) - (rankById.get(b.id) ?? 99)
      );
      const nowIso = new Date().toISOString();
      for (let i = 0; i < orderedDefaults.length; i++) {
        const tab = orderedDefaults[i];
        await query(
          'INSERT INTO menu_tabs (id, label, description, icon, kind, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING',
          [tab.id, tab.label, tab.description || '', tab.icon || 'utensils', tab.kind || 'group', i + 1, nowIso, nowIso]
        );
      }
      await query(
        "INSERT INTO settings (key, value, updated_at) VALUES ('menu_tabs_order', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at",
        [JSON.stringify(orderedDefaults.map((t) => t.id)), nowIso]
      );
    }
  } catch (err) {
    console.warn('[Migrations] Note on menu_tabs table seed:', err.message);
  }

  // Migration v7: Sync menu sections (exact 24-section order), dish names, renames & updated rates from restaurant_menu_data.json
  try {
    const existingCats = await query('SELECT id, name, group_id, image_url, image_public_id FROM categories');
    const v7DoneRows = await query("SELECT value FROM settings WHERE key = 'menu_v7_catalog_sync_done' LIMIT 1");
    if (existingCats.length > 0 && v7DoneRows?.[0]?.value !== '1') {
      const menuDataFile = path.resolve(__dirname, '../../public/menu/restaurant_menu_data.json');
      if (fs.existsSync(menuDataFile)) {
        const rawJson = JSON.parse(fs.readFileSync(menuDataFile, 'utf8'));
        const nowIso = new Date().toISOString();

        const [markupRow] = await query("SELECT value FROM settings WHERE key = 'special_markup_percent' LIMIT 1");
        const [stepRow] = await query("SELECT value FROM settings WHERE key = 'rounding_step' LIMIT 1");
        const markupPct = Number(markupRow?.value ?? 10);
        const roundingStep = Math.max(1, Number(stepRow?.value ?? 1));
        const calcSpecialPrice = (baseVal) =>
          Math.round((Number(baseVal) * (1 + markupPct / 100)) / roundingStep) * roundingStep;

        const tabRows = await query('SELECT id, kind FROM menu_tabs');
        const activeGroupIds = tabRows.filter((t) => t.kind !== 'all' && t.id !== 'all').map((t) => t.id);
        const activeGroupSet = new Set(activeGroupIds);
        const existingCatById = new Map(existingCats.map((c) => [c.id, c]));

        for (const cat of rawJson.categories || []) {
          const prevCat = existingCatById.get(cat.id);
          const groupId =
            prevCat && activeGroupSet.has(prevCat.group_id)
              ? prevCat.group_id
              : activeGroupIds.length > 0
                ? normalizeCategoryGroupId(cat.group_id, cat.name || cat.id, activeGroupIds)
                : cat.group_id || 'main_course';
          const imgUrl =
            prevCat?.image_url && !String(prevCat.image_url).includes('placeholder') && !String(prevCat.image_url).startsWith('/images/dishes/')
              ? prevCat.image_url
              : (cat.image_url || '/images/dish-placeholder.svg');
          const imgPubId =
            prevCat?.image_url && !String(prevCat.image_url).includes('placeholder')
              ? (prevCat.image_public_id || null)
              : (cat.image_public_id || null);

          await query(
            `INSERT INTO categories (id, name, description, group_id, image_url, image_public_id, visible, sort_order, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8, $9)
             ON CONFLICT (id) DO UPDATE SET
               name = EXCLUDED.name,
               group_id = EXCLUDED.group_id,
               image_url = EXCLUDED.image_url,
               image_public_id = EXCLUDED.image_public_id,
               visible = 1,
               sort_order = EXCLUDED.sort_order,
               updated_at = EXCLUDED.updated_at`,
            [cat.id, cat.name, '', groupId, imgUrl, imgPubId, cat.sort_order, nowIso, nowIso]
          );
        }

        const LEGACY_DISH_RENAME_TO_NEW = new Map([
          ['veg cheese sandwich', 'veg cheese'],
          ['aloo tikki', 'aloo tikka'],
          ['methi aloo tikki', 'methi aloo tikka'],
          ['paneer pepper fry', 'paneer paper fry'],
          ['paneer steak schezwan sauce', 'paneer steak shezwan sauce'],
          ['thai panner', 'thai paneer'],
          ['veg schezwan finger', 'veg shezwan finger'],
          ['honey chilli potato', 'honey chilly potato'],
          ['panner pahadi tikka', 'paneer pahadi tikka'],
          ['tandoori aloo tikha', 'tandoori aloo tikka'],
          ['garlic corn noodles', 'garlic noodles'],
          ['veg makhanwala', 'veg makhanwala (sweet)'],
          ['veg shahi kurma', 'veg shahi kurma (sweet)'],
          ['veg khema', 'veg kheme'],
          ['malai kofta', 'malai kofta (sweet)'],
          ['methi malai', 'methi malai (sweet)'],
          ['methi malai mutter', 'methi malai muttor (sweet)'],
          ['paneer butter masala', 'paneer butter masala (sweet)'],
          ['shahi panner', 'shahi paneer (sweet)'],
          ['mutter paneer', 'muttor paneer'],
          ['paneer makhanwala', 'paneer makhanwala (sweet)'],
          ['paneer kaju kurma', 'paneer kaju kurma (sweet)'],
          ['matar kaju kurma', 'matar kaju kurma (sweet)'],
          ['veg kaju kurma', 'veg kaju kurma (sweet)'],
          ['amol veg garden', 'amol veg gardan'],
          ['amol veg patiala', 'amol veg patiyala'],
          ['amol veg jalfrezi', 'amol veg jal frezi'],
          ['boondi raita', 'bundi raita'],
          ['vanilla ice cream', 'vanilla'],
          ['butterscotch ice cream', 'butterscotch'],
          ['chocolate ice cream', 'chocolate'],
          ['cold drinks (250 ml)', 'cold drinks (250ml)'],
        ]);

        const jsonByDishId = new Map();
        const jsonByLowerName = new Map();
        for (const item of rawJson.dishes || []) {
          const idKey = typeof item.id === 'number' ? `dish_${item.id}` : String(item.id || '');
          if (idKey) jsonByDishId.set(idKey, item);
          if (item.name) jsonByLowerName.set(String(item.name).trim().toLowerCase(), item);
        }

        const existingDishes = await query(
          'SELECT id, name, category_id, special_price_override, is_available, is_visible, show_image, scope, order_url, video_url, description, serving_note, ingredient_note FROM dishes WHERE deleted_at IS NULL'
        );
        const existingById = new Map(existingDishes.map((d) => [d.id, d]));
        const existingByLower = new Map(existingDishes.map((d) => [String(d.name || '').trim().toLowerCase(), d]));

        const matchedJsonIds = new Set();
        const keptDbDishIds = new Set();

        for (const d of existingDishes) {
          const lowerName = String(d.name || '').trim().toLowerCase();
          const aliasedTarget = LEGACY_DISH_RENAME_TO_NEW.get(lowerName);
          const target =
            jsonByDishId.get(d.id) ||
            jsonByLowerName.get(lowerName) ||
            (aliasedTarget ? jsonByLowerName.get(aliasedTarget) : null);

          if (!target) continue;
          const targetId = typeof target.id === 'number' ? `dish_${target.id}` : String(target.id);
          if (matchedJsonIds.has(targetId)) continue;

          matchedJsonIds.add(targetId);
          keptDbDishIds.add(d.id);

          const basePrice = Number(target.price || 0);
          const specialPrice = calcSpecialPrice(basePrice);
          await query(
            `UPDATE dishes SET
              name = $1,
              category_id = $2,
              price_type = 'single',
              base_price = $3,
              special_price = $4,
              ingredients = $5,
              gravy_type = $6,
              main_ingredient = $7,
              tags = $8,
              spice_level = $9,
              sort_order = $10,
              deleted_at = NULL,
              updated_at = $11
             WHERE id = $12`,
            [
              target.name,
              target.category_id,
              basePrice,
              specialPrice,
              JSON.stringify(Array.isArray(target.ingredients) ? target.ingredients : []),
              target.gravy_type || 'none',
              target.main_ingredient || '',
              JSON.stringify(Array.isArray(target.tags) ? target.tags : []),
              target.spice_level || 'none',
              Number(target.sort_order || 0),
              nowIso,
              d.id,
            ]
          );
        }

        for (const target of rawJson.dishes || []) {
          const targetId = typeof target.id === 'number' ? `dish_${target.id}` : String(target.id);
          if (matchedJsonIds.has(targetId)) continue;

          const basePrice = Number(target.price || 0);
          const specialPrice = calcSpecialPrice(basePrice);
          await query(
            `INSERT INTO dishes (
              id, name, description, category_id, serving_note, ingredient_note, ingredients, gravy_type, main_ingredient,
              price_type, base_price, special_price, special_price_override, tags, spice_level, badges,
              is_available, is_visible, show_image, scope, sort_order, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'single', $10, $11, NULL, $12, $13, $14, $15, 1, $16, 'both', $17, $18, $19)
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              category_id = EXCLUDED.category_id,
              price_type = 'single',
              base_price = EXCLUDED.base_price,
              special_price = EXCLUDED.special_price,
              ingredients = EXCLUDED.ingredients,
              gravy_type = EXCLUDED.gravy_type,
              main_ingredient = EXCLUDED.main_ingredient,
              tags = EXCLUDED.tags,
              spice_level = EXCLUDED.spice_level,
              sort_order = EXCLUDED.sort_order,
              deleted_at = NULL,
              updated_at = EXCLUDED.updated_at`,
            [
              targetId,
              target.name,
              target.description || '',
              target.category_id,
              target.serving_note || '',
              target.ingredient_note || '',
              JSON.stringify(Array.isArray(target.ingredients) ? target.ingredients : []),
              target.gravy_type || 'none',
              target.main_ingredient || '',
              basePrice,
              specialPrice,
              JSON.stringify(Array.isArray(target.tags) ? target.tags : []),
              target.spice_level || 'none',
              JSON.stringify(Array.isArray(target.badges) ? target.badges : []),
              target.is_available !== undefined ? (target.is_available ? 1 : 0) : 1,
              target.show_image ? 1 : 0,
              Number(target.sort_order || 0),
              nowIso,
              nowIso,
            ]
          );
          keptDbDishIds.add(targetId);

          const imgs = Array.isArray(target.images) ? target.images.filter(Boolean) : [];
          for (let i = 0; i < imgs.length; i++) {
            const imgUrl = imgs[i];
            const pubId = target.image_public_id && i === 0 ? target.image_public_id : extractCloudinaryPublicId(imgUrl);
            await query(
              'INSERT INTO dish_images (id, dish_id, public_id, url, sort_order, is_cover, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING',
              [`${targetId}_img_${i}`, targetId, pubId, imgUrl, i, i === 0 ? 1 : 0, nowIso]
            );
          }
        }

        // Remove deprecated dishes no longer present in the new menu
        for (const d of existingDishes) {
          if (keptDbDishIds.has(d.id)) continue;
          await query('DELETE FROM dish_images WHERE dish_id = $1', [d.id]);
          await query('DELETE FROM dish_variants WHERE dish_id = $1', [d.id]);
          await query('DELETE FROM dishes WHERE id = $1', [d.id]);
        }

        // Remove stale empty categories outside the canonical 24 sections
        const canonCatIdSet = new Set((rawJson.categories || []).map((c) => c.id));
        for (const prevCat of existingCats) {
          if (canonCatIdSet.has(prevCat.id)) continue;
          await query(
            'DELETE FROM categories WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM dishes WHERE dishes.category_id = categories.id AND dishes.deleted_at IS NULL)',
            [prevCat.id]
          );
        }

        for (const flagKey of ['menu_v4_reorg_done', 'menu_v7_catalog_sync_done']) {
          await query(
            'INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at',
            [flagKey, '1', nowIso]
          );
        }
        console.log(`[Migrations] Synced v7 menu catalog (${rawJson.categories.length} sections, ${rawJson.dishes.length} dishes).`);
      }
    }
  } catch (err) {
    console.warn('[Migrations] Note on v7 menu catalog sync:', err.message);
  }

  // Migration v8: Remove "Sakhar Peth" variants from persisted site content, SEO meta, gallery captions & update privacy copy
  try {
    const v8DoneRows = await query("SELECT value FROM settings WHERE key = 'location_sakhar_peth_cleanup_v8' LIMIT 1");
    if (v8DoneRows?.[0]?.value !== '1') {
      const nowIso = new Date().toISOString();

      const siteRows = await query("SELECT key, data FROM site_content WHERE key = 'contact'");
      for (const row of siteRows) {
        if (!row.data) continue;
        try {
          const parsed = typeof row.data === 'string' ? JSON.parse(row.data) : { ...row.data };
          if (typeof parsed.address === 'string' && /sakhar[\s-]*peth/i.test(parsed.address)) {
            parsed.address = stripSakharPethLocation(parsed.address);
            await query(
              'UPDATE site_content SET data = $1, updated_at = $2 WHERE key = $3',
              [JSON.stringify(parsed), nowIso, row.key]
            );
          }
        } catch { }
      }

      const seoRows = await query('SELECT id, title, meta_description FROM seo_pages');
      for (const row of seoRows) {
        const nextTitle = typeof row.title === 'string' && /sakhar[\s-]*peth/i.test(row.title)
          ? stripSakharPethLocation(row.title)
          : row.title;
        const nextDesc = typeof row.meta_description === 'string' && /sakhar[\s-]*peth/i.test(row.meta_description)
          ? stripSakharPethLocation(row.meta_description)
          : row.meta_description;
        if (nextTitle !== row.title || nextDesc !== row.meta_description) {
          await query(
            'UPDATE seo_pages SET title = $1, meta_description = $2, updated_at = $3 WHERE id = $4',
            [nextTitle, nextDesc, nowIso, row.id]
          );
        }
      }

      const galleryRows = await query('SELECT id, alt_text, caption FROM gallery_items');
      for (const row of galleryRows) {
        const nextAlt = typeof row.alt_text === 'string' && /sakhar[\s-]*peth/i.test(row.alt_text)
          ? stripSakharPethLocation(row.alt_text)
          : row.alt_text;
        const nextCap = typeof row.caption === 'string' && /sakhar[\s-]*peth/i.test(row.caption)
          ? stripSakharPethLocation(row.caption)
          : row.caption;
        if (nextAlt !== row.alt_text || nextCap !== row.caption) {
          await query(
            'UPDATE gallery_items SET alt_text = $1, caption = $2, updated_at = $3 WHERE id = $4',
            [nextAlt, nextCap, nowIso, row.id]
          );
        }
      }

      const privacyRows = await query("SELECT id, content_html FROM legal_pages WHERE id = 'privacy-policy' LIMIT 1");
      const currentPrivacyHtml = String(privacyRows?.[0]?.content_html || '');
      if (currentPrivacyHtml.includes('through our contact form')) {
        await query(
          'UPDATE legal_pages SET content_html = $1, updated_at = $2 WHERE id = $3',
          [LEGAL_CONFIG.PAGES['privacy-policy'].contentHtml, nowIso, 'privacy-policy']
        );
      }

      await query(
        'INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at',
        ['location_sakhar_peth_cleanup_v8', '1', nowIso]
      );
      console.log('[Migrations] Completed v8 Sakhar Peth location cleanup.');
    }
  } catch (err) {
    console.warn('[Migrations] Note on v8 Sakhar Peth cleanup:', err.message);
  }

  // ── Seed default website showcase, hero banner & about page content (v9) ────
  try {
    const nowV9 = new Date().toISOString();
    const v9Defaults = [
      ['home_showcase', DEFAULT_HOME_SHOWCASE],
      ['pure_veg_banner', DEFAULT_PURE_VEG_BANNER],
      ['about_hero', DEFAULT_ABOUT_HERO],
      ['about_story', DEFAULT_ABOUT_STORY],
      ['nav_explore', DEFAULT_NAV_EXPLORE],
    ];
    for (const [sectionKey, defaultData] of v9Defaults) {
      await query(
        'INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING',
        [sectionKey, JSON.stringify(defaultData), nowV9]
      );
    }
  } catch (err) {
    console.warn('[Migrations] Note on v9 website content seed:', err.message);
  }

  console.log('[Migrations] Tables and indexes created successfully.');
}

export default runMigrations;

