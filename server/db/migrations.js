import { exec, query, isPostgres } from './connection.js';

export const SCHEMA_VERSION = '2026-12-05-v1';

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

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category_id TEXT NOT NULL,
      serving_note TEXT,
      price_type TEXT NOT NULL DEFAULT 'single',
      base_price REAL,
      special_price REAL,
      special_price_override REAL,
      tags TEXT,
      spice_level TEXT NOT NULL DEFAULT 'none',
      badges TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_visible INTEGER NOT NULL DEFAULT 1,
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
      bg_color TEXT NOT NULL DEFAULT '#1E7B46',
      hover_color TEXT NOT NULL DEFAULT '#ea580c',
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

    CREATE INDEX IF NOT EXISTS idx_menu_buttons_sort ON menu_buttons(is_enabled, sort_order);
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

  // Migration: Ensure dishes.order_url and dishes.video_url exist on legacy DBs
  try {
    const existingCols = isPostgres
      ? (
          await query(
            "SELECT column_name AS name FROM information_schema.columns WHERE table_name = 'dishes' AND column_name IN ('order_url', 'video_url')"
          )
        ).map((c) => c.name)
      : (await query('PRAGMA table_info(dishes)')).map((c) => c.name);

    if (!existingCols.includes('order_url')) {
      await query('ALTER TABLE dishes ADD COLUMN order_url TEXT');
    }
    if (!existingCols.includes('video_url')) {
      await query('ALTER TABLE dishes ADD COLUMN video_url TEXT');
    }
  } catch (err) {
    console.warn('[Migrations] Note on dishes order_url/video_url migration:', err.message);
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
      ['gal-1', '/images/dishes/popular/crispy-chilli-paneer.webp', 'Crispy Chilli Paneer', 'Fresh cottage cheese tossed with bell peppers and a spicy garlic sauce.'],
      ['gal-2', '/images/hero-storefront.jpg', 'Amol Veg Resto Storefront', 'Our pure vegetarian restaurant in Sakhar Peth, Solapur.'],
      ['gal-3', '/images/dishes/popular/paneer-butter-masala.webp', 'Paneer Butter Masala', 'Rich tomato, butter and cashew gravy finished with fresh cream.'],
      ['gal-4', '/images/dishes/popular/solapuri-shev-bhaji.webp', 'Solapuri Shev Bhaji', 'Authentic Solapur spicy red gravy topped with crisp gram flour sev.'],
      ['gal-5', '/images/dishes/popular/special-veg-thali.webp', 'Special Veg Thali', 'A complete vegetarian feast with rotis, seasonal curries, dal and rice.'],
      ['gal-6', '/images/hero-dish-card.jpg', 'Fresh Vegetarian Spread', 'A table spread of freshly prepared pure vegetarian dishes.'],
      ['gal-7', '/images/dishes/tandoori-roti-naan/butter-tandoori-roti.webp', 'Butter Tandoori Roti', 'Fresh roti baked to order in our tandoor and finished with butter.'],
    ];
    for (const [id, url, alt, caption] of seededGalleryPhotos) {
      await query(
        "UPDATE gallery_items SET url = ?, alt_text = ?, caption = ?, updated_at = ? WHERE id = ? AND url LIKE 'https://images.unsplash.com/%'",
        [url, alt, caption, new Date().toISOString(), id]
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
      ['/images/dishes/popular/dish-1.jpg', '/images/dishes/popular/crispy-chilli-paneer.webp'],
      ['/images/dishes/popular/dish-1.webp', '/images/dishes/popular/crispy-chilli-paneer.webp'],
      ['/images/dishes/popular/dish-2.jpg', '/images/dishes/popular/paneer-butter-masala.webp'],
      ['/images/dishes/popular/dish-2.webp', '/images/dishes/popular/paneer-butter-masala.webp'],
      ['/images/dishes/popular/dish-3.jpg', '/images/dishes/popular/solapuri-shev-bhaji.webp'],
      ['/images/dishes/popular/dish-3.webp', '/images/dishes/popular/solapuri-shev-bhaji.webp'],
      ['/images/dishes/popular/dish-4.jpg', '/images/dishes/popular/special-veg-thali.webp'],
      ['/images/dishes/popular/dish-4.webp', '/images/dishes/popular/special-veg-thali.webp'],
    ];
    for (const [oldUrl, nextUrl] of popularRenames) {
      await query(
        'UPDATE popular_dishes SET image_url = ?, updated_at = ? WHERE image_url = ?',
        [nextUrl, nowIso, oldUrl]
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

  console.log('[Migrations] Tables and indexes created successfully.');
}

export default runMigrations;

