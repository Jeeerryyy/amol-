import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { query } from './connection.js';
import { runMigrations } from './migrations.js';
import { env } from '../config/env.js';
import { REVIEW_CONFIG } from '../../review.config.js';
import { LEGAL_CONFIG } from '../../legal.config.js';
import { DEFAULT_MENU_TABS, normalizeCategoryGroupId } from '../../menuTabs.config.js';
import {
  DEFAULT_HOME_SHOWCASE,
  DEFAULT_PURE_VEG_BANNER,
  DEFAULT_ABOUT_HERO,
  DEFAULT_ABOUT_STORY,
  DEFAULT_NAV_EXPLORE,
} from '../../websiteContent.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function batchInsert(table, columns, rows, chunkSize = 40) {
  if (!rows || rows.length === 0) return;
  const colList = columns.join(', ');
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const chunk = rows.slice(offset, offset + chunkSize);
    const params = [];
    const placeholders = chunk
      .map((row) => {
        const rowPh = row.map((val) => {
          params.push(val);
          return `$${params.length}`;
        });
        return `(${rowPh.join(', ')})`;
      })
      .join(', ');
    await query(
      `INSERT INTO ${table} (${colList}) VALUES ${placeholders} ON CONFLICT (id) DO NOTHING`,
      params
    );
  }
}

export async function seedDatabase({ skipMigrations = false } = {}) {
  if (!skipMigrations) {
    await runMigrations();
  }

  console.log('[Seed] Checking and seeding database...');
  const now = new Date().toISOString();

  // 1. SEED OWNER ONLY IF NONE EXISTS (prevents resetting owner's password on server restart!)
  const existingOwners = await query('SELECT id, email FROM owner LIMIT 1');
  if (existingOwners.length === 0) {
    const adminEmail = env.adminEmail;
    const adminPassword = env.adminInitialPassword;
    if (!adminPassword) {
      throw new Error(
        'ADMIN_INITIAL_PASSWORD must be configured before seeding a new owner account in production.'
      );
    }
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const ownerId = 'owner_1';

    await query(
      'INSERT INTO owner (id, email, password_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5)',
      [ownerId, adminEmail, passwordHash, now, now]
    );
    console.log(`[Seed] Seeded initial owner account: ${adminEmail}`);
  } else {
    console.log(`[Seed] Owner account already present (${existingOwners[0].email}). Password preserved.`);
  }

  // 2. SEED SETTINGS (Pricing)
  const defaultSettings = [
    { key: 'special_markup_percent', value: '10' },
    { key: 'rounding_step', value: '1' },
    { key: 'restaurant_name', value: 'Amol Veg Resto' },
    { key: 'dish_images_mode', value: 'off' },
  ];
  for (const s of defaultSettings) {
    const existing = await query('SELECT key FROM settings WHERE key = $1', [s.key]);
    if (existing.length === 0) {
      await query('INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3)', [s.key, s.value, now]);
    }
  }

  // 3. SEED QR CODES
  const defaultQRs = [
    { id: 'menu', slug: 'menu', label: 'Main Menu Stand', destination: '/menu/', is_enabled: 1 },
    { id: 'special', slug: 'special', label: 'Special Menu Stand', destination: '/special-menu/', is_enabled: 1 },
    { id: 'review', slug: 'review', label: 'Review Us', destination: '/review', is_enabled: 1 },
  ];
  for (const qr of defaultQRs) {
    const existing = await query('SELECT id FROM qr_codes WHERE id = $1', [qr.id]);
    if (existing.length === 0) {
      await query(
        'INSERT INTO qr_codes (id, slug, label, destination, is_enabled, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [qr.id, qr.slug, qr.label, qr.destination, qr.is_enabled, now, now]
      );
    } else {
      await query(
        "UPDATE qr_codes SET slug = $1 WHERE id = $2 AND (slug IS NULL OR slug = '')",
        [qr.slug, qr.id]
      );
    }
  }

  // 4. SEED MENUS
  const defaultMenus = [
    {
      id: 'main',
      title: 'Menu',
      subtitle: 'Pure Vegetarian Delights',
      video_url: '/hero-video.mp4',
      video_public_id: null,
      poster_url: '',
      poster_public_id: null,
    },
    {
      id: 'special',
      title: 'Special Menu',
      subtitle: 'Exclusive Dining & Chef Specials',
      video_url: '/hero-video.mp4',
      video_public_id: null,
      poster_url: '',
      poster_public_id: null,
    },
  ];
  for (const m of defaultMenus) {
    const existing = await query('SELECT id FROM menus WHERE id = $1', [m.id]);
    if (existing.length === 0) {
      await query(
        'INSERT INTO menus (id, title, subtitle, video_url, video_public_id, poster_url, poster_public_id, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [m.id, m.title, m.subtitle, m.video_url, m.video_public_id, m.poster_url, m.poster_public_id, now]
      );
    }
  }

  // 5. SEED REVIEW SETTINGS & OPTIONS
  const existingGoogleUrl = await query("SELECT value FROM review_settings WHERE key = 'google_review_url'");
  if (existingGoogleUrl.length === 0) {
    await query("INSERT INTO review_settings (key, value, updated_at) VALUES ('google_review_url', $1, $2)", [
      REVIEW_CONFIG.GOOGLE_REVIEW_URL,
      now,
    ]);
  } else if (
    existingGoogleUrl[0]?.value === 'https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76' ||
    existingGoogleUrl[0]?.value === 'https://search.google.com/local/writereview?placeid=ChIJs1lJkU3bxTsRjoXzzGxpTGw'
  ) {
    await query("UPDATE review_settings SET value = $1, updated_at = $2 WHERE key = 'google_review_url'", [
      REVIEW_CONFIG.GOOGLE_REVIEW_URL,
      now,
    ]);
  }

  const existingOptions = await query('SELECT id FROM review_options');
  if (existingOptions.length === 0) {
    let sortOrder = 1;
    for (const opt of REVIEW_CONFIG.OPTIONS) {
      await query(
        'INSERT INTO review_options (id, label, positive_only, ai_hint, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [
          opt.id,
          opt.label,
          opt.positiveOnly ? 1 : 0,
          opt.aiHint || '',
          1,
          sortOrder++,
          now,
          now,
        ]
      );
    }
  }

  // 6. SEED SITE CONTENT & LEGAL & SEO
  const defaultLegal = [
    {
      id: 'privacy-policy',
      title: LEGAL_CONFIG.PAGES['privacy-policy'].title,
      content_html: LEGAL_CONFIG.PAGES['privacy-policy'].contentHtml,
    },
    {
      id: 'terms-and-conditions',
      title: LEGAL_CONFIG.PAGES['terms-and-conditions'].title,
      content_html: LEGAL_CONFIG.PAGES['terms-and-conditions'].contentHtml,
    },
  ];

  for (const lp of defaultLegal) {
    const existing = await query('SELECT id FROM legal_pages WHERE id = $1', [lp.id]);
    if (existing.length === 0) {
      await query('INSERT INTO legal_pages (id, title, content_html, updated_at) VALUES ($1, $2, $3, $4)', [
        lp.id,
        lp.title,
        lp.content_html.trim(),
        now,
      ]);
    }
  }

  const defaultSeo = [
    {
      id: 'home',
      title: 'Amol Veg Resto | Best Pure Veg Restaurant in Solapur',
      meta_description: `100% pure veg restaurant in Solapur near Ashok Chowk. Paneer, Punjabi, Malvani, Chinese, Tandoori, pizza & sandwiches. Call ${LEGAL_CONFIG.BUSINESS.phone}.`,
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'menu',
      title: 'Pure Veg Menu & Prices (273 Dishes) | Amol Veg Resto',
      meta_description: 'Browse 273 pure veg dishes across 24 categories at Amol Veg Resto Solapur — Paneer, Punjabi, Malvani, Chinese, Tandoori, Pizza & Sandwiches (₹15–₹450).',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'special-menu',
      title: 'Special Menu | Amol Veg Resto Solapur',
      meta_description: 'Exclusive dining specials and chef signatures at Amol Veg Resto Solapur.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 1, // Hidden from search engine crawlers
    },
    {
      id: 'about',
      title: 'About Us | Amol Veg Resto Solapur (Since 1990)',
      meta_description: 'Learn about Amol Veg Resto, serving 100% pure vegetarian family dining in Solapur near Ashok Chowk since 1990 with refined oil & Jain options.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'gallery',
      title: 'Photo Gallery | Amol Veg Resto Solapur',
      meta_description: 'See inside Amol Veg Resto in Solapur — storefront, clean air-conditioned family dining halls, and spacious seating near Ashok Chowk.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'contact',
      title: 'Contact & Directions | Amol Veg Resto Solapur',
      meta_description: `Visit Amol Veg Resto at Karnik Nagar Road near Ashok Chowk, Solapur. Open daily 11 AM–11:30 PM. Call ${LEGAL_CONFIG.BUSINESS.phone} for tables or takeaway.`,
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'faq',
      title: 'Frequently Asked Questions | Amol Veg Resto Solapur',
      meta_description: 'Answers about opening hours, pure-veg & Jain food preparation, AC family seating, parking, digital menu prices, and takeaway parcels in Solapur.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'review',
      title: 'Share Your Review | Amol Veg Resto',
      meta_description: 'Share your dining feedback for Amol Veg Resto, Solapur.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 1,
    },
    {
      id: 'privacy-policy',
      title: 'Privacy Policy | Amol Veg Resto Solapur',
      meta_description: 'Privacy policy for Amol Veg Resto website, digital menu, and QR services.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
    {
      id: 'terms-and-conditions',
      title: 'Terms & Conditions | Amol Veg Resto Solapur',
      meta_description: 'Terms and conditions for Amol Veg Resto digital menu and restaurant services.',
      og_image_url: '/images/hero-storefront.jpg',
      noindex: 0,
    },
  ];

  for (const s of defaultSeo) {
    const existing = await query('SELECT id FROM seo_pages WHERE id = $1', [s.id]);
    if (existing.length === 0) {
      await query(
        'INSERT INTO seo_pages (id, title, meta_description, og_image_url, noindex, updated_at) VALUES ($1, $2, $3, $4, $5, $6)',
        [s.id, s.title, s.meta_description, s.og_image_url, s.noindex, now]
      );
    }
  }

  // 6B. SEED MENU TABS IF EMPTY
  const tabCountRows = await query('SELECT COUNT(*) as count FROM menu_tabs');
  if (Number(tabCountRows?.[0]?.count || 0) === 0 && DEFAULT_MENU_TABS.length > 0) {
    for (let i = 0; i < DEFAULT_MENU_TABS.length; i++) {
      const tab = DEFAULT_MENU_TABS[i];
      await query(
        'INSERT INTO menu_tabs (id, label, description, icon, kind, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING',
        [tab.id, tab.label, tab.description || '', tab.icon || 'utensils', tab.kind || 'group', i + 1, now, now]
      );
    }
  }

  // 7. SEED INITIAL DISHES & CATEGORIES FROM restaurant_menu_data.json IF EMPTY
  const dishCount = await query('SELECT COUNT(*) as count FROM dishes');
  if (Number(dishCount[0]?.count || 0) === 0) {
    const menuDataFile = path.resolve(__dirname, '../../public/menu/restaurant_menu_data.json');
    if (fs.existsSync(menuDataFile)) {
      try {
        const rawJson = JSON.parse(fs.readFileSync(menuDataFile, 'utf8'));
        const cats = rawJson.categories || [];
        const dishList = rawJson.dishes || [];

        console.log(`[Seed] Ingesting ${cats.length} categories and ${dishList.length} dishes from JSON...`);

        const catRows = [];
        let catOrder = 1;
        for (const cat of cats) {
          const catName = typeof cat === 'string' ? cat : (cat.name || cat.id);
          const matchedDish = dishList.find((d) => d.category === catName && d.category_id);
          const catId = (typeof cat === 'object' && cat?.id)
            ? cat.id
            : (matchedDish?.category_id || String(catName).toLowerCase().replace(/[^a-z0-9]/g, '-') || `cat_${catOrder}`);
          const catGroupId = normalizeCategoryGroupId(typeof cat === 'object' ? cat?.group_id : null, catId || catName);
          const catImgUrl = typeof cat === 'object' && cat !== null ? (cat.image_url || cat.image || null) : null;
          const catImgPubId = typeof cat === 'object' && cat !== null ? (cat.image_public_id || null) : null;
          catRows.push([catId, catName, '', catGroupId, catImgUrl, catImgPubId, 1, catOrder++, now, now]);
        }
        await batchInsert(
          'categories',
          ['id', 'name', 'description', 'group_id', 'image_url', 'image_public_id', 'visible', 'sort_order', 'created_at', 'updated_at'],
          catRows,
          50
        );

        const dishRows = [];
        const imageRows = [];
        const variantRows = [];
        let dishOrder = 1;
        for (const d of dishList) {
          const dishId = typeof d.id === 'number' ? `dish_${d.id}` : (d.id || `dish_${dishOrder}`);
          const price = Number(d.price || d.base_price || 100);
          const markup = 10;
          const specialPrice = Math.round(price * (1 + markup / 100));

          const dishSortOrder = Number.isFinite(Number(d.sort_order))
            ? Number(d.sort_order)
            : dishOrder;

          dishRows.push([
            dishId,
            d.name,
            d.description || '',
            d.category_id || (cats[0]?.id || 'pizza'),
            d.serving_note || '',
            d.ingredient_note || '',
            JSON.stringify(Array.isArray(d.ingredients) ? d.ingredients : []),
            d.gravy_type || 'none',
            d.main_ingredient || '',
            d.variants && d.variants.length > 0 ? 'variants' : 'single',
            price,
            specialPrice,
            null,
            JSON.stringify(d.tags || []),
            d.spice_level || 'none',
            JSON.stringify(d.badges || []),
            d.is_available !== undefined ? (d.is_available ? 1 : 0) : 1,
            1,
            d.show_image ? 1 : 0,
            'both',
            dishSortOrder,
            now,
            now,
          ]);
          dishOrder++;

          const imgs = Array.isArray(d.images)
            ? d.images.filter(Boolean)
            : (d.image ? [d.image] : []);
          imgs.forEach((imgUrl, idx) => {
            const matchPub = String(imgUrl).match(/\/image\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i);
            const pubId = d.image_public_id && idx === 0 ? d.image_public_id : (matchPub ? matchPub[1] : null);
            imageRows.push([`${dishId}_img_${idx}`, dishId, pubId, imgUrl, idx, idx === 0 ? 1 : 0, now]);
          });

          if (d.variants && Array.isArray(d.variants)) {
            let vOrder = 1;
            for (const v of d.variants) {
              const vPrice = Number(v.price || v.base_price || price);
              const vSpecial = Math.round(vPrice * 1.1);
              variantRows.push([
                `var_${dishId}_${vOrder}`,
                dishId,
                v.name || v.label,
                vPrice,
                vSpecial,
                null,
                vOrder++,
                now,
              ]);
            }
          }
        }

        await batchInsert(
          'dishes',
          [
            'id', 'name', 'description', 'category_id', 'serving_note', 'ingredient_note', 'ingredients', 'gravy_type', 'main_ingredient', 'price_type',
            'base_price', 'special_price', 'special_price_override',
            'tags', 'spice_level', 'badges', 'is_available', 'is_visible', 'show_image', 'scope', 'sort_order',
            'created_at', 'updated_at',
          ],
          dishRows,
          40
        );
        await batchInsert(
          'dish_images',
          ['id', 'dish_id', 'public_id', 'url', 'sort_order', 'is_cover', 'created_at'],
          imageRows,
          80
        );
        await batchInsert(
          'dish_variants',
          ['id', 'dish_id', 'label', 'base_price', 'special_price', 'special_price_override', 'sort_order', 'created_at'],
          variantRows,
          80
        );
        for (const flagKey of ['menu_v4_reorg_done', 'menu_v7_catalog_sync_done']) {
          await query(
            'INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at',
            [flagKey, '1', now]
          );
        }
        console.log(`[Seed] Ingestion completed with ${dishList.length} menu items.`);
      } catch (e) {
        console.error('[Seed Error] Failed to parse menu json:', e);
      }
    }
  }

  // 8. SEED GALLERY PHOTOS IF EMPTY
  const existingGallery = await query('SELECT id FROM gallery_items LIMIT 1');
  if (existingGallery.length === 0) {
    console.log('[Seed] Seeding initial 7 gallery photographs...');
    const defaultGalleryPhotos = [
      {
        id: 'gal-1',
        url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp',
        public_id: 'amol-veg-resto/dishes/popular/crispy-chilli-paneer',
        alt_text: 'Crispy Chilli Paneer',
        caption: 'Fresh cottage cheese tossed with bell peppers and a spicy garlic sauce.',
        category: 'food',
        aspect: 'wide',
        sort_order: 1,
      },
      {
        id: 'gal-2',
        url: '/images/hero-storefront.jpg',
        public_id: null,
        alt_text: 'Amol Veg Resto Storefront',
        caption: 'Our pure vegetarian restaurant in Solapur.',
        category: 'ambience',
        aspect: 'wide',
        sort_order: 2,
      },
      {
        id: 'gal-3',
        url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp',
        public_id: 'amol-veg-resto/dishes/popular/paneer-butter-masala',
        alt_text: 'Paneer Butter Masala',
        caption: 'Rich tomato, butter and cashew gravy finished with fresh cream.',
        category: 'food',
        aspect: 'wide',
        sort_order: 3,
      },
      {
        id: 'gal-4',
        url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp',
        public_id: 'amol-veg-resto/dishes/popular/solapuri-shev-bhaji',
        alt_text: 'Solapuri Shev Bhaji',
        caption: 'Authentic Solapur spicy red gravy topped with crisp gram flour sev.',
        category: 'food',
        aspect: 'standard',
        sort_order: 4,
      },
      {
        id: 'gal-5',
        url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp',
        public_id: 'amol-veg-resto/dishes/popular/special-veg-thali',
        alt_text: 'Special Veg Thali',
        caption: 'A complete vegetarian feast with rotis, seasonal curries, dal and rice.',
        category: 'food',
        aspect: 'standard',
        sort_order: 5,
      },
      {
        id: 'gal-6',
        url: '/images/hero-dish-card.jpg',
        public_id: null,
        alt_text: 'Fresh Vegetarian Spread',
        caption: 'A table spread of freshly prepared pure vegetarian dishes.',
        category: 'dining',
        aspect: 'standard',
        sort_order: 6,
      },
      {
        id: 'gal-7',
        url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408443/amol-veg-resto/dishes/tandoori-roti-naan/butter-tandoori-roti.webp',
        public_id: 'amol-veg-resto/dishes/tandoori-roti-naan/butter-tandoori-roti',
        alt_text: 'Butter Tandoori Roti',
        caption: 'Fresh roti baked to order in our tandoor and finished with butter.',
        category: 'kitchen',
        aspect: 'standard',
        sort_order: 7,
      },
    ];

    for (const p of defaultGalleryPhotos) {
      await query(
        'INSERT INTO gallery_items (id, url, public_id, alt_text, caption, category, aspect, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [p.id, p.url, p.public_id || null, p.alt_text, p.caption, p.category, p.aspect, 1, p.sort_order, now, now]
      );
    }
    console.log('[Seed] Successfully seeded 7 gallery photographs.');
  }

  // 8. SEED MENU ACTION BUTTONS (Customizable buttons: WhatsApp, Call Waiter, Zomato, Swiggy, Custom)
  const existingButtons = await query('SELECT id FROM menu_buttons LIMIT 1');
  if (existingButtons.length === 0) {
    const defaultButtons = [
      {
        id: 'btn_whatsapp',
        type: 'whatsapp',
        label: 'Order via WhatsApp',
        phone: '+91 72496 64983',
        url: 'https://wa.me/917249664983',
        bg_color: '#3A2118',
        hover_color: '#F58220',
        is_enabled: 1,
        sort_order: 1,
      },
      {
        id: 'btn_waiter',
        type: 'call_waiter',
        label: 'Call Waiter',
        phone: '',
        url: '',
        bg_color: '#2B170B',
        hover_color: '#C04A0C',
        is_enabled: 1,
        sort_order: 2,
      },
      {
        id: 'btn_zomato',
        type: 'zomato',
        label: 'Order on Zomato',
        phone: '',
        url: 'https://www.zomato.com/solapur',
        bg_color: '#E23744',
        hover_color: '#B81D29',
        is_enabled: 1,
        sort_order: 3,
      },
      {
        id: 'btn_swiggy',
        type: 'swiggy',
        label: 'Order on Swiggy',
        phone: '',
        url: 'https://www.swiggy.com/restaurants',
        bg_color: '#FC8019',
        hover_color: '#D8660C',
        is_enabled: 1,
        sort_order: 4,
      },
    ];

    for (const b of defaultButtons) {
      await query(
        'INSERT INTO menu_buttons (id, type, label, url, phone, bg_color, hover_color, is_enabled, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [b.id, b.type, b.label, b.url, b.phone, b.bg_color, b.hover_color, b.is_enabled, b.sort_order, now, now]
      );
    }
    console.log('[Seed] Seeded default customizable menu action buttons.');
  }

  // 9. SEED POPULAR DISHES IF EMPTY
  const existingPopular = await query('SELECT id FROM popular_dishes LIMIT 1');
  if (existingPopular.length === 0) {
    const defaultPopular = [
      {
        id: 'pop-1',
        title: 'Crispy Chilli Paneer',
        description: 'Fresh cottage cheese cubes tossed with bell peppers & spicy garlic sauce.',
        price: '₹150',
        image_url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp',
        image_public_id: 'amol-veg-resto/dishes/popular/crispy-chilli-paneer',
        sort_order: 1,
      },
      {
        id: 'pop-2',
        title: 'Paneer Butter Masala',
        description: 'Rich tomato, butter and cashew nut gravy finished with fresh cream.',
        price: '₹180',
        image_url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp',
        image_public_id: 'amol-veg-resto/dishes/popular/paneer-butter-masala',
        sort_order: 2,
      },
      {
        id: 'pop-3',
        title: 'Solapuri Shev Bhaji',
        description: 'Authentic Solapur spicy red gravy topped with crisp gram flour sev.',
        price: '₹130',
        image_url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp',
        image_public_id: 'amol-veg-resto/dishes/popular/solapuri-shev-bhaji',
        sort_order: 3,
      },
      {
        id: 'pop-4',
        title: 'Special Veg Thali',
        description: 'Complete traditional feast with fresh rotis, seasonal curries, dal and rice.',
        price: '₹220',
        image_url: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp',
        image_public_id: 'amol-veg-resto/dishes/popular/special-veg-thali',
        sort_order: 4,
      },
    ];
    for (const p of defaultPopular) {
      await query(
        'INSERT INTO popular_dishes (id, title, description, price, image_url, image_public_id, is_visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
        [p.id, p.title, p.description, p.price, p.image_url, p.image_public_id || null, 1, p.sort_order, now, now]
      );
    }
    console.log('[Seed] Seeded default 4 popular dishes.');
  }

  // 10. SEED SITE CONTENT DEFAULTS IF MISSING
  const defaultSiteContent = {
    contact: {
      phone: LEGAL_CONFIG.BUSINESS.phone,
      alternate_phone: LEGAL_CONFIG.BUSINESS.secondaryPhone,
      email: LEGAL_CONFIG.BUSINESS.contactEmail,
      address: LEGAL_CONFIG.BUSINESS.address,
      maps_url: 'https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76',
      instagram: '',
      facebook: '',
      whatsapp: LEGAL_CONFIG.BUSINESS.phone,
    },
    footer: {
      fssai_license: '',
      opening_hours: '11:00 AM – 11:30 PM',
      copyright_text: '© 2026 Amol Veg Resto. All rights reserved.',
      note: '100% Pure Vegetarian • Freshly Prepared Daily',
    },
    popular_header: {
      prefix: 'Our',
      highlight: 'Popular Dishes',
      subtitle: 'SIMPLE INGREDIENTS, MEMORABLE FLAVOURS.',
    },
    home_showcase: DEFAULT_HOME_SHOWCASE,
    pure_veg_banner: DEFAULT_PURE_VEG_BANNER,
    about_hero: DEFAULT_ABOUT_HERO,
    about_story: DEFAULT_ABOUT_STORY,
    nav_explore: DEFAULT_NAV_EXPLORE,
  };
  for (const [key, dataObj] of Object.entries(defaultSiteContent)) {
    const existing = await query('SELECT key FROM site_content WHERE key = $1', [key]);
    if (existing.length === 0) {
      await query('INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2, $3)', [
        key,
        JSON.stringify(dataObj),
        now,
      ]);
    }
  }

  console.log('[Seed] Database initialization complete.');
}

export default seedDatabase;

