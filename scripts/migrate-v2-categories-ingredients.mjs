import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query, withTransaction, closeDb } from '../server/db/connection.js';
import { runMigrations } from '../server/db/migrations.js';
import { CATEGORY_V2_DEFINITIONS, DEFAULT_MASTER_INGREDIENTS } from '../server/data/ingredientsCatalog.js';
import { parseJsonArray } from '../server/lib/json.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LEGACY_CATEGORY_FALLBACK = {
  'grill-sandwich': 'grill-sandwiches',
  'burger': 'burgers',
  'cold-coffee': 'beverages',
  'milkshake': 'beverages',
  'milk-shake': 'beverages',
  'drinks': 'beverages',
  'soup': 'soups',
  'boondi-raita': 'raita',
  'chinese': 'chinese-starters',
  'starters': 'masala-papad',
  'tandoori-starters': 'paneer-starters',
  'chinese-rice': 'chinese-rice',
  'punjabi-dishes': 'main-course',
  'amol-special-dishes': 'amol-veg-special',
  'bhartiya-roti': 'roti-naan',
  'tandoori-roti---naan': 'roti-naan',
  'ice-cream---cold-drinks': 'ice-cream',
};

const normName = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\[verify\]/gi, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export async function migrateCatalogV2() {
  await runMigrations();

  const jsonPath = path.resolve(__dirname, '../public/menu/restaurant_menu_data.json');
  const menuJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const canonDishByNorm = new Map(menuJson.dishes.map((d) => [normName(d.name), d]));
  const canonCatIds = new Set(CATEGORY_V2_DEFINITIONS.map((c) => c.id));
  const now = new Date().toISOString();

  await withTransaction(async () => {
    // 1. Ensure master 150 ingredients exist without touching any admin-added custom rows
    for (const ing of DEFAULT_MASTER_INGREDIENTS) {
      await query(
        'INSERT INTO ingredients (id, name, group_name, is_custom, sort_order, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
        [ing.id, ing.name, ing.group_name, 0, ing.sort_order, now]
      );
    }

    // 2. Upsert all 23 reorganized categories with verified Cloudinary URLs, group_id, and sort_order
    for (const cat of CATEGORY_V2_DEFINITIONS) {
      const existing = await query('SELECT id FROM categories WHERE id = $1', [cat.id]);
      if (existing.length > 0) {
        await query(
          'UPDATE categories SET name = $1, group_id = $2, image_url = $3, image_public_id = $4, visible = $5, sort_order = $6, updated_at = $7 WHERE id = $8',
          [cat.name, cat.group_id, cat.image_url, cat.image_public_id, 1, cat.sort_order, now, cat.id]
        );
      } else {
        await query(
          'INSERT INTO categories (id, name, description, group_id, image_url, image_public_id, visible, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
          [cat.id, cat.name, '', cat.group_id, cat.image_url, cat.image_public_id, 1, cat.sort_order, now, now]
        );
      }
    }

    // 3. Remap every existing DB dish (preserving prices, variants, visibility, availability)
    const dbDishes = await query('SELECT id, name, category_id, tags, spice_level FROM dishes');
    let updatedDishes = 0;
    for (const dbDish of dbDishes) {
      const canon = canonDishByNorm.get(normName(dbDish.name));
      if (canon) {
        const cleanName = String(dbDish.name || '').replace(/\s*\[VERIFY\]\s*/gi, '').trim() || canon.name;
        const currentTags = parseJsonArray(dbDish.tags, ['veg']);
        const mergedTags = [];
        const seenLower = new Set();
        for (const t of [...currentTags, ...(canon.tags || [])]) {
          const s = String(t || '').trim();
          if (!s) continue;
          const lower = s.toLowerCase();
          if (seenLower.has(lower)) {
            const idx = mergedTags.findIndex((x) => x.toLowerCase() === lower);
            if (idx !== -1 && (canon.tags || []).includes(s)) mergedTags[idx] = s;
            continue;
          }
          seenLower.add(lower);
          mergedTags.push(s);
        }

        await query(
          `UPDATE dishes SET
            name = $1,
            category_id = $2,
            ingredients = $3,
            ingredient_note = $4,
            tags = $5,
            spice_level = $6,
            sort_order = $7,
            updated_at = $8
          WHERE id = $9`,
          [
            cleanName,
            canon.category_id,
            JSON.stringify(canon.ingredients || []),
            canon.ingredient_note || '',
            JSON.stringify(mergedTags),
            canon.spice_level || dbDish.spice_level || 'none',
            canon.sort_order,
            now,
            dbDish.id,
          ]
        );
        updatedDishes++;
      } else if (!canonCatIds.has(dbDish.category_id)) {
        const mappedCat = LEGACY_CATEGORY_FALLBACK[dbDish.category_id] || 'main-course';
        await query('UPDATE dishes SET category_id = $1, updated_at = $2 WHERE id = $3', [
          mappedCat,
          now,
          dbDish.id,
        ]);
      }
    }

    // 4. Clean legacy seeded boilerplate descriptions (preserving any custom owner descriptions)
    await query(
      "UPDATE dishes SET description = '', updated_at = $1 WHERE description LIKE 'Authentic pure vegetarian % prepared fresh with traditional spices.'",
      [now]
    );

    // 5. Remove obsolete legacy categories now that zero dishes reference them
    const allCats = await query('SELECT id FROM categories');
    let removedCats = 0;
    for (const cat of allCats) {
      if (canonCatIds.has(cat.id)) continue;
      const [{ count }] = await query('SELECT COUNT(*) AS count FROM dishes WHERE category_id = $1', [cat.id]);
      if (Number(count || 0) === 0) {
        await query('DELETE FROM categories WHERE id = $1', [cat.id]);
        removedCats++;
      }
    }

    console.log(
      `[MigrateV2] Categories synced: ${CATEGORY_V2_DEFINITIONS.length} | Old categories removed: ${removedCats} | Dishes updated: ${updatedDishes}`
    );
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  migrateCatalogV2()
    .then(async () => {
      if (typeof closeDb === 'function') await closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[MigrateV2] Migration failed:', err);
      if (typeof closeDb === 'function') await closeDb();
      process.exit(1);
    });
}
