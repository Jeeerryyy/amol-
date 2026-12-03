import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { query } from './connection.js';
import { runMigrations } from './migrations.js';
import { env } from '../config/env.js';
import { REVIEW_CONFIG } from '../../review.config.js';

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

export async function seedDatabase() {
  await runMigrations();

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
      title: 'Privacy Policy',
      content_html: `
        <h2>Privacy Policy for Amol Veg Resto</h2>
        <p>Last updated: ${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        <p>At Amol Veg Resto, we take privacy seriously. When you use our digital menu or leave a review, we collect minimal data required to provide a seamless dining experience.</p>
        <h3>Information We Collect</h3>
        <p>We do not collect names, credit card numbers, or personal identifying information on our public digital menu. We record anonymous QR scan metrics (device type, operating system, and visit timestamp) to optimize service speed.</p>
        <h3>Contact & Inquiries</h3>
        <p>For any questions regarding privacy, please contact us at owner@amolvegresto.in or call our restaurant counter.</p>
      `,
    },
    {
      id: 'terms-and-conditions',
      title: 'Terms & Conditions',
      content_html: `
        <h2>Terms & Conditions</h2>
        <p>Last updated: ${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        <p>Welcome to Amol Veg Resto. By accessing our website and digital paper menu, you agree to comply with and be bound by the following terms.</p>
        <h3>Menu Pricing & Availability</h3>
        <p>All prices listed on our digital menu are in Indian Rupees (INR) and are inclusive of applicable taxes unless stated otherwise. Prices and dish availability are subject to change without notice based on fresh market produce.</p>
        <h3>Pure Vegetarian Guarantee</h3>
        <p>Amol Veg Resto strictly operates a 100% pure vegetarian kitchen facility with separate handling and clean hygiene standards.</p>
      `,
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
      meta_description: 'Authentic 100% pure vegetarian dining in Sakhar Peth, Solapur. South Indian dosas, rich North Indian curries, Chinese, Punjabi thalis & mocktails.',
      og_image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
      noindex: 0,
    },
    {
      id: 'menu',
      title: 'Digital Menu & Prices | Amol Veg Resto Solapur',
      meta_description: 'Explore 280+ pure vegetarian delicacies at Amol Veg Resto Solapur. Crisp dosas, rich thalis, paneer curries, sandwiches & Chinese. View latest rates.',
      og_image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80',
      noindex: 0,
    },
    {
      id: 'special-menu',
      title: 'Special Menu | Amol Veg Resto Solapur',
      meta_description: 'Exclusive Dining Delights and Chef Specials at Amol Veg Resto Solapur.',
      og_image_url: '',
      noindex: 1, // Hidden from search engine crawlers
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
          catRows.push([catId, catName, '', 1, catOrder++, now, now]);
        }
        await batchInsert(
          'categories',
          ['id', 'name', 'description', 'visible', 'sort_order', 'created_at', 'updated_at'],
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

          dishRows.push([
            dishId,
            d.name,
            d.description || '',
            d.category_id || (cats[0]?.id || 'grill-sandwich'),
            d.serving_note || '',
            d.variants && d.variants.length > 0 ? 'variants' : 'single',
            price,
            specialPrice,
            null,
            JSON.stringify(d.tags || ['veg']),
            d.spice_level || 'none',
            JSON.stringify(d.badges || []),
            d.is_available !== undefined ? (d.is_available ? 1 : 0) : 1,
            1,
            'both',
            dishOrder++,
            now,
            now,
          ]);

          const imgs = Array.isArray(d.images)
            ? d.images.filter(Boolean)
            : (d.image ? [d.image] : []);
          imgs.forEach((imgUrl, idx) => {
            imageRows.push([`${dishId}_img_${idx}`, dishId, null, imgUrl, idx, idx === 0 ? 1 : 0, now]);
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
            'id', 'name', 'description', 'category_id', 'serving_note', 'price_type',
            'base_price', 'special_price', 'special_price_override',
            'tags', 'spice_level', 'badges', 'is_available', 'is_visible', 'scope', 'sort_order',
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
        url: '/images/dishes/popular/crispy-chilli-paneer.webp',
        alt_text: 'Crispy Chilli Paneer',
        caption: 'Fresh cottage cheese tossed with bell peppers and a spicy garlic sauce.',
        category: 'food',
        aspect: 'wide',
        sort_order: 1,
      },
      {
        id: 'gal-2',
        url: '/images/hero-storefront.jpg',
        alt_text: 'Amol Veg Resto Storefront',
        caption: 'Our pure vegetarian restaurant in Sakhar Peth, Solapur.',
        category: 'ambience',
        aspect: 'wide',
        sort_order: 2,
      },
      {
        id: 'gal-3',
        url: '/images/dishes/popular/paneer-butter-masala.webp',
        alt_text: 'Paneer Butter Masala',
        caption: 'Rich tomato, butter and cashew gravy finished with fresh cream.',
        category: 'food',
        aspect: 'wide',
        sort_order: 3,
      },
      {
        id: 'gal-4',
        url: '/images/dishes/popular/solapuri-shev-bhaji.webp',
        alt_text: 'Solapuri Shev Bhaji',
        caption: 'Authentic Solapur spicy red gravy topped with crisp gram flour sev.',
        category: 'food',
        aspect: 'standard',
        sort_order: 4,
      },
      {
        id: 'gal-5',
        url: '/images/dishes/popular/special-veg-thali.webp',
        alt_text: 'Special Veg Thali',
        caption: 'A complete vegetarian feast with rotis, seasonal curries, dal and rice.',
        category: 'food',
        aspect: 'standard',
        sort_order: 5,
      },
      {
        id: 'gal-6',
        url: '/images/hero-dish-card.jpg',
        alt_text: 'Fresh Vegetarian Spread',
        caption: 'A table spread of freshly prepared pure vegetarian dishes.',
        category: 'dining',
        aspect: 'standard',
        sort_order: 6,
      },
      {
        id: 'gal-7',
        url: '/images/dishes/tandoori-roti-naan/butter-tandoori-roti.webp',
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
        [p.id, p.url, null, p.alt_text, p.caption, p.category, p.aspect, 1, p.sort_order, now, now]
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
        bg_color: '#1E7B46',
        hover_color: '#ea580c',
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

  console.log('[Seed] Database initialization complete.');
}

export default seedDatabase;

