export const GRAVY_TYPES = ['none', 'gravy', 'dry'];
export const SPICE_LEVELS = ['none', 'mild', 'medium', 'spicy', 'extra_spicy'];

export const DEFAULT_MASTER_TAGS = [
  { id: 'tag_spicy', name: 'Spicy', hint: 'Medium-hot to fiery chilli or masala heat', sort_order: 1 },
  { id: 'tag_sweet', name: 'Sweet', hint: 'Sweet, creamy, or dessert-style items', sort_order: 2 },
  { id: 'tag_crunchy', name: 'Crunchy', hint: 'Crisp-fried, papad, or toasted crunch texture', sort_order: 3 },
  { id: 'tag_overloaded_cheese', name: 'Overloaded Cheese', hint: 'Extra mozzarella or melted cheese loaded', sort_order: 4 },
  { id: 'tag_green_gravy', name: 'Green Gravy', hint: 'Palak, hariyali, or mint-herb gravy base', sort_order: 5 },
  { id: 'tag_red_green_gravy', name: 'Red & Green Gravy', hint: 'Signature twin-gravy preparation', sort_order: 6 },
  { id: 'tag_jain', name: 'Jain', hint: 'Available without onion or garlic', sort_order: 7 },
];

export function slugifyTagId(name) {
  const clean = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `tag_${clean || 'custom'}`;
}

export function normalizeGravyType(value) {
  const clean = String(value || '').trim().toLowerCase();
  if (clean === 'gravy' || clean === 'dry') return clean;
  return 'none';
}

export function normalizeSpiceLevel(value) {
  const clean = String(value || '').trim().toLowerCase();
  return SPICE_LEVELS.includes(clean) ? clean : 'none';
}

export function normalizeMainIngredient(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

/**
 * Cleans dish tags and keeps the Spicy tag synchronized with spice_level.
 */
export function normalizeDishTagsAndSpice(rawTags, rawSpiceLevel = 'none', { syncSpicyFromSpice = true } = {}) {
  const spice = normalizeSpiceLevel(rawSpiceLevel);
  const inputList = Array.isArray(rawTags)
    ? rawTags
    : String(rawTags || '')
        .split(/[;|,]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const seen = new Map();
  for (const item of inputList) {
    const clean = String(item || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (lower === 'veg') continue;
    if (!seen.has(lower)) {
      seen.set(lower, clean);
    }
  }

  let finalSpice = spice;
  const hasSpicyTag = seen.has('spicy');
  if (hasSpicyTag && (finalSpice === 'none' || finalSpice === 'mild')) {
    finalSpice = 'spicy';
  }
  if (syncSpicyFromSpice && (finalSpice === 'spicy' || finalSpice === 'extra_spicy') && !hasSpicyTag) {
    seen.set('spicy', 'Spicy');
  }

  return {
    tags: Array.from(seen.values()),
    spice_level: finalSpice,
  };
}

/**
 * Deterministic inference for backfilling gravy_type, spice_level, main_ingredient, and tags.
 */
export function inferDishAttributes(dish) {
  const name = String(dish?.name || '').trim();
  const catId = String(dish?.category_id || '').trim().toLowerCase();
  const ingText = Array.isArray(dish?.ingredients) ? dish.ingredients.join(' ').toLowerCase() : '';
  const n = name.toLowerCase();

  // 1. gravy_type
  let gravy_type = 'none';
  if (catId === 'soup' || catId === 'soups') {
    gravy_type = 'gravy';
  } else if (['pizza', 'grill-sandwich', 'grill-sandwiches', 'french-fries', 'burger', 'burgers', 'biryani', 'noodles', 'bhartiya-roti', 'tandoori-roti', 'roti-naan', 'parathas', 'tandoori'].includes(catId)) {
    gravy_type = 'dry';
  } else if (catId === 'rice' || catId === 'chinese-rice') {
    gravy_type = /triple/.test(n) ? 'gravy' : 'dry';
  } else if (['paneer-starter', 'paneer-starters', 'chinese', 'chinese-starters'].includes(catId)) {
    gravy_type = /\b(gravy|sauce)\b/.test(n) ? 'gravy' : 'dry';
  } else if (catId === 'salads' || catId === 'raita' || catId === 'boondi-raita') {
    gravy_type = 'none';
  } else if (catId === 'starter' || catId === 'masala-papad') {
    if (/salad/.test(n)) {
      gravy_type = 'none';
    } else {
      gravy_type = 'dry';
    }
  } else if (['main-course', 'panjabi-dishes', 'punjabi-dishes', 'paneer-main-course', 'kaju-special', 'amol-special-dishes', 'amol-veg-special'].includes(catId)) {
    gravy_type = /\b(jeera|fry|burji|bhurji|tikka snacks|kabab|platter|dry)\b/.test(n) ? 'dry' : 'gravy';
  }

  // 2. spice_level
  const existingTags = Array.isArray(dish?.tags) ? dish.tags : [];
  const hasExistingSpicyTag = existingTags.some((t) => String(t).trim().toLowerCase() === 'spicy');
  let spice_level = normalizeSpiceLevel(dish?.spice_level);

  const isSweetOrPlain =
    ['cold-coffee', 'milk-shake', 'milkshake', 'brownie', 'ice-cream', 'drinks', 'beverages', 'salads', 'raita', 'boondi-raita', 'bhartiya-roti', 'tandoori-roti', 'roti-naan', 'parathas'].includes(catId) ||
    /^(roasted papad|green salad|tomato salad|kakdi salad|salted french fries|half plain rice|basmati plain rice|basmati ghee rice|curd rice|cold drinks)/i.test(name);

  if (isSweetOrPlain) {
    spice_level = 'none';
  } else if (
    spice_level === 'spicy' ||
    spice_level === 'extra_spicy' ||
    hasExistingSpicyTag ||
    /\b(spicy|kolhapuri|schezwan|shezwan|chilly|chilli|manchurian|65|peri peri|hot & sour|hot and sour|kadai|jalfrezi|jal frezi|bhuna|tava bhaji|triple|achari|achar|pepper|paper fry|hot garlic|hot pan|ghati|hyderabadi|hydrabadi)\b/.test(n)
  ) {
    spice_level = spice_level === 'extra_spicy' ? 'extra_spicy' : 'spicy';
  } else if (
    catId === 'pizza' ||
    catId === 'grill-sandwich' ||
    catId === 'grill-sandwiches' ||
    catId === 'burger' ||
    catId === 'burgers' ||
    /cream of|lemon coriander|noodle soup|makhani|makhanwala|butter masala|shahi|kurma|korma|malai|creamy|kaju curry|sweetcorn|margherita|farm house|cheese loaded|crowded house|jeera rice|fried rice|hakka noodles|noodles|pulav|khichadi|cheese tomato|cheese anguri|mushroom/.test(n)
  ) {
    spice_level = spice_level === 'medium' ? 'medium' : 'mild';
  } else {
    spice_level = spice_level === 'mild' ? 'mild' : 'medium';
  }

  // 3. main_ingredient
  let main_ingredient = 'Mixed Veg';
  if (catId === 'bhartiya-roti' || catId === 'tandoori-roti' || catId === 'roti-naan' || /\b(roti|naan|paratha|chapati|bhakari|kulcha)\b/.test(n)) {
    main_ingredient = /\baloo\b/.test(n) ? 'Potato' : /\bpaneer\b/.test(n) ? 'Paneer' : 'Wheat & Flour';
  } else if (/\b(paneer|panner|cottage cheese)\b/.test(n) || catId === 'paneer-main-course' || catId === 'paneer-starter' || catId === 'paneer-starters') {
    main_ingredient = /\baloo\b/.test(n) ? 'Potato' : /\bbaby corn\b/.test(n) ? 'Babycorn' : /\bmushroom\b/.test(n) ? 'Mushroom' : 'Paneer';
  } else if (/\b(kaju|cashew)\b/.test(n) || catId === 'kaju-special') {
    main_ingredient = 'Cashew (Kaju)';
  } else if (/\bmushroom\b/.test(n)) {
    main_ingredient = 'Mushroom';
  } else if (/\b(babycorn|baby corn)\b/.test(n)) {
    main_ingredient = 'Babycorn';
  } else if (/\b(gobi|gobhi)\b/.test(n)) {
    main_ingredient = 'Cauliflower (Gobi)';
  } else if (/\b(aloo|potato|french fries|tikki)\b/.test(n) || catId === 'french-fries') {
    main_ingredient = 'Potato';
  } else if (/\bdal\b/.test(n)) {
    main_ingredient = 'Lentils (Dal)';
  } else if (/\b(palak|spinach)\b/.test(n)) {
    main_ingredient = 'Spinach (Palak)';
  } else if (/\bmethi\b/.test(n)) {
    main_ingredient = 'Fenugreek (Methi)';
  } else if (/\bbaingan\b/.test(n)) {
    main_ingredient = 'Brinjal (Baingan)';
  } else if (/\bbhendi\b/.test(n)) {
    main_ingredient = 'Bhindi (Okra)';
  } else if (/\b(corn|sweetcorn)\b/.test(n)) {
    main_ingredient = 'Sweet Corn';
  } else if (/\bcheese\b/.test(n) || catId === 'pizza' || /cheese/.test(ingText)) {
    main_ingredient = 'Cheese';
  } else if (catId === 'cold-coffee' || /\bcold coffee\b/.test(n)) {
    main_ingredient = 'Coffee';
  } else if (catId === 'brownie' || /\bchocolate|brownie|oreo|kit kat\b/.test(n)) {
    main_ingredient = 'Chocolate';
  } else if (catId === 'drinks' || catId === 'beverages' || /\bcold drink\b/.test(n)) {
    main_ingredient = 'Beverage';
  } else if (catId === 'ice-cream' || catId === 'milk-shake' || catId === 'milkshake' || /\b(milk\s*shake|ice\s*cream)\b/.test(n)) {
    main_ingredient = 'Milk & Cream';
  } else if (catId === 'salads' || /\bsalad\b/.test(n)) {
    main_ingredient = 'Fresh Salad Veg';
  } else if (catId === 'raita' || catId === 'boondi-raita' || /\braita|curd\b/.test(n)) {
    main_ingredient = 'Curd';
  } else if (/\bpapad\b/.test(n)) {
    main_ingredient = 'Papad';
  } else if (catId === 'noodles' || /\bnoodle\b/.test(n)) {
    main_ingredient = 'Noodles';
  } else if (catId === 'rice' || catId === 'chinese-rice' || catId === 'biryani' || /\brice|biryani|pulav|khichadi\b/.test(n)) {
    main_ingredient = 'Rice';
  } else if (/\btomato\b/.test(n)) {
    main_ingredient = 'Tomato';
  }

  // 4. tags
  const normalized = normalizeDishTagsAndSpice(existingTags, spice_level, { syncSpicyFromSpice: true });
  const tagSet = new Map(normalized.tags.map((t) => [t.toLowerCase(), t]));

  if (['cold-coffee', 'milk-shake', 'milkshake', 'brownie', 'drinks', 'beverages'].includes(catId) || (catId === 'ice-cream' && !/\bcold drink\b/i.test(n))) {
    tagSet.set('sweet', 'Sweet');
  }
  if (/\b(crunch|crispy|fries|papad|kadak)\b/.test(n) && !tagSet.has('crunchy')) {
    tagSet.set('crunchy', 'Crunchy');
  }
  if (/\b(palak|hariyali|harabhara|green)\b/.test(n) && ['main-course', 'panjabi-dishes', 'punjabi-dishes', 'paneer-main-course', 'kaju-special', 'amol-special-dishes', 'amol-veg-special', 'biryani'].includes(catId)) {
    if (!tagSet.has('red & green gravy')) {
      tagSet.set('green gravy', 'Green Gravy');
    }
  }

  return {
    gravy_type,
    spice_level: normalized.spice_level,
    main_ingredient,
    tags: Array.from(tagSet.values()),
  };
}
