import fs from 'fs';
import path from 'path';
import { LEGAL_CONFIG, RESTAURANT_PRIMARY_PHONE } from '../legal.config.js';
import {
  DEFAULT_MENU_TABS,
  DEFAULT_MENU_TABS_ORDER,
  getMenuTabIconSvg,
  normalizeCategoryGroupId,
  normalizeMenuTabsList,
} from '../menuTabs.config.js';
import { DEFAULT_MASTER_TAGS } from '../server/data/tagsCatalog.js';

const menuDataPath = path.resolve('public/menu/restaurant_menu_data.json');
const menuTemplatePath = path.resolve('public/menu/index.template.html');
const menuIndexPath = path.resolve('public/menu/index.html');

const menuData = JSON.parse(fs.readFileSync(menuDataPath, 'utf8'));
const categories = menuData.categories || [];
const dishes = menuData.dishes || [];

console.log(`Prerendering ${categories.length} categories and ${dishes.length} dishes...`);

const activeMenuTabs = normalizeMenuTabsList(
  menuData.menu_tabs || DEFAULT_MENU_TABS,
  menuData.menu_tabs_order || DEFAULT_MENU_TABS_ORDER
);
const assignableTabIds = activeMenuTabs
  .filter((t) => t.kind !== 'all' && t.id !== 'all')
  .map((t) => t.id);

const LEGACY_SUBCATEGORIES_BY_TAB = {
  main_course: ['Main Course', 'Panjabi Dishes', 'Paneer Main Course', 'Kaju Special', 'Amol Special Dishes', 'Rice', 'Raita', 'Bhartiya Roti', 'Tandoori Roti'],
  starters: ['Starter', 'Paneer Starter', 'Chinese', 'Tandoori', 'Soup', 'Chinese Rice', 'Noodles'],
  fast_food: ['Grill Sandwich', 'French Fries', 'Cold Coffee', 'Brownie', 'Pizza', 'Burger', 'Milk Shake', 'Ice Cream'],
};

function resolveMainGroup(catOrName) {
  if (catOrName && typeof catOrName === 'object') {
    return normalizeCategoryGroupId(
      catOrName.group_id,
      catOrName.name || catOrName.id,
      assignableTabIds
    );
  }
  const lower = String(catOrName || '').trim().toLowerCase();
  for (const [tabId, subList] of Object.entries(LEGACY_SUBCATEGORIES_BY_TAB)) {
    if (assignableTabIds.includes(tabId) && subList.some((sc) => sc.toLowerCase() === lower)) {
      return tabId;
    }
  }
  return normalizeCategoryGroupId(null, catOrName, assignableTabIds);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsSingle(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'");
}

function safeMediaUrl(raw, fallback = '/images/dish-placeholder.svg', optimizeWidth = 480) {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed) || trimmed.startsWith('//')) {
    return fallback;
  }
  const marker = '/image/upload/';
  if (/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(trimmed)) {
    const idx = trimmed.indexOf(marker);
    const after = trimmed.slice(idx + marker.length);
    const firstSeg = after.split('/')[0] || '';
    if (!(/^(?:[a-z]{1,3}_[^,/]+,?)+$/i.test(firstSeg) && !/^v\d+$/i.test(firstSeg))) {
      return `${trimmed.slice(0, idx + marker.length)}f_auto,q_auto:good,c_limit,w_${optimizeWidth}/${after}`;
    }
  }
  return trimmed;
}

// 1. Build Main Category Tabs HTML
const defaultTab = activeMenuTabs[0] || DEFAULT_MENU_TABS[0];
const defaultMainGroup = defaultTab.id;
const isDefaultAll = defaultTab.kind === 'all' || defaultTab.id === 'all';
const mainTabsHtml = activeMenuTabs.map((def) => {
  const isActive = def.id === defaultMainGroup;
  const safeIdAttr = escapeHtml(escapeJsSingle(def.id));
  const safeLabel = escapeHtml(def.label);
  const iconHtml = getMenuTabIconSvg(def.icon);
  return `
    <button
      type="button"
      class="main-cat-btn ${isActive ? 'active' : ''}"
      data-group="${escapeHtml(def.id)}"
      onclick="selectMainCategory('${safeIdAttr}')"
      aria-label="${safeLabel}"
      aria-pressed="${isActive}"
    >
      <span class="main-cat-icon">${iconHtml}</span>
      <span class="main-cat-label">${safeLabel}</span>
    </button>
  `;
}).join('');

const normalizedCats = categories.map((c) =>
  typeof c === 'string'
    ? { id: c.toLowerCase().replace(/[^a-z0-9]/g, '-'), name: c, group_id: resolveMainGroup(c) }
    : {
        id: c.id || c.name,
        name: c.name || c.label || c.id,
        group_id: resolveMainGroup(c),
        image_url: c.image_url || c.image || '',
      }
);

// 3. Build Dishes Grid HTML (prerender all 23 categories for SEO crawlers; dish cards have no food images)
function renderDishCardHtml(d) {
  const isSoldOut = d.is_available === 0 || d.is_available === false;
  const cardClasses = `menu-dish-card dish-text-card ${isSoldOut ? 'sold-out' : ''}`;

  let priceStr = `₹ ${Number(d.price) || 0}`;
  if (d.variants && d.variants.length > 0) {
    const lowest = Math.min(...d.variants.map((v) => Number(v.price) || 0));
    priceStr = `₹ ${lowest}+`;
  }

  const cleanName = String(d.name || '').replace(/\s*\[VERIFY\]\s*/gi, '').trim();
  const safeName = escapeHtml(cleanName);
  const ingText = Array.isArray(d.ingredients) && d.ingredients.length > 0
    ? `Ingredients: ${d.ingredients.join(', ')}`
    : `${cleanName} prepared fresh at Amol Veg Resto.`;
  const safeDesc = escapeHtml(d.description || d.ingredient_note || ingText);
  const safeIdAttr = escapeHtml(escapeJsSingle(d.id));
  const tagPills = (Array.isArray(d.tags) ? d.tags : [])
    .map((t) => String(t || '').trim())
    .filter((t) => t && t.toLowerCase() !== 'veg')
    .slice(0, 4)
    .map((t) => {
      const lower = t.toLowerCase();
      let cls = 'dish-card-tag-pill';
      if (lower === 'spicy') cls += ' tag-spicy';
      else if (lower === 'sweet' || lower.includes('cheese')) cls += ' tag-cheese';
      else if (!['crunchy', 'green gravy', 'red & green gravy', 'jain'].includes(lower)) cls += ' tag-custom';
      return `<span class="${cls}">${escapeHtml(t)}</span>`;
    })
    .join('');

  return `
    <article class="${cardClasses}" role="button" tabindex="0" onclick="openDish('${safeDishIdAttrHelper(safeIdAttr)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDish('${safeDishIdAttrHelper(safeIdAttr)}');}" itemscope itemtype="https://schema.org/MenuItem">
      <div class="dish-card-body">
        <div>
          ${isSoldOut ? '<div class="dish-text-status-row"><span class="dish-text-pill soldout">Sold Out</span></div>' : ''}
          <h3 class="dish-card-title" itemprop="name">
            <span class="dish-veg-symbol" title="Pure Veg"><span class="dish-veg-symbol-dot"></span></span>
            <span class="dish-title-text">${safeName}</span>
          </h3>
          ${tagPills ? `<div class="dish-card-tags-row">${tagPills}</div>` : ''}
        </div>
        <p class="sr-only" itemprop="description">${safeDesc}</p>
        <link itemprop="suitableForDiet" href="https://schema.org/VegetarianDiet" />
        <div class="dish-card-price" itemprop="offers" itemscope itemtype="https://schema.org/Offer">
          <meta itemprop="price" content="${Number(d.price) || 0}" />
          <meta itemprop="priceCurrency" content="INR" />
          ${priceStr}
        </div>
      </div>
    </article>
  `;
}

function safeDishIdAttrHelper(val) {
  return val;
}

let initialTabCategoriesHtml = '';
let initialTabCategoriesCount = 0;
let renderedCategoriesCount = 0;
let dishesGridHtml = '';
categories.forEach((cat) => {
  const catLabel = typeof cat === 'string' ? cat : cat.name || cat.label;
  const catId = typeof cat === 'string' ? cat : cat.id || cat.name;
  const catIdSlug = catLabel.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const mainGroup = resolveMainGroup(cat);

  const catDishes = dishes
    .filter((d) => {
      const cName = typeof d.category === 'object' && d.category !== null ? d.category.name : d.category;
      return cName === catLabel || d.category_id === catIdSlug || d.category_id === catId || d.category_id === catLabel;
    })
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' }));

  if (catDishes.length === 0) return;

  renderedCategoriesCount++;
  const inInitialTab = isDefaultAll || mainGroup === defaultMainGroup;
  if (inInitialTab) {
    initialTabCategoriesCount++;
    const catObjImg = typeof cat === 'object' && cat !== null ? (cat.image_url || cat.image || '') : '';
    const firstDishWithImg = catDishes.find((d) => d.images && d.images.length > 0 && d.images[0] && !String(d.images[0]).includes('dish-placeholder'));
    const coverUrl = safeMediaUrl(catObjImg || (firstDishWithImg ? firstDishWithImg.images[0] : '/images/dish-placeholder.svg'));
    const loadingAttr = initialTabCategoriesCount <= 10 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" fetchpriority="auto"';
    const safeCat = escapeHtml(catLabel);
    const safeCatAttr = escapeHtml(escapeJsSingle(catLabel));

    initialTabCategoriesHtml += `
    <article class="menu-dish-card menu-category-card" role="button" tabindex="0" onclick="selectCategory('${safeCatAttr}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectCategory('${safeCatAttr}');}" aria-label="Open ${safeCat} category (${catDishes.length} items)">
      <div class="dish-card-image-box">
        <img src="${escapeHtml(coverUrl)}" alt="${safeCat} at Amol Veg Resto" class="dish-card-img" ${loadingAttr} decoding="async" onload="this.parentNode && this.parentNode.classList.add('loaded')" onerror="this.src='/images/dish-placeholder.svg'; this.parentNode && this.parentNode.classList.add('loaded')">
      </div>
      <div class="dish-card-body">
        <h3 class="dish-card-title category-card-title">
          <span class="dish-title-text">${safeCat}</span>
        </h3>
        <div class="category-card-meta">
          <span>${catDishes.length} ${catDishes.length === 1 ? 'dish' : 'dishes'}</span>
          <span class="category-card-arrow" aria-hidden="true">→</span>
        </div>
      </div>
    </article>
  `;
  }

  dishesGridHtml += `
    <section class="category-group-block ssr-hidden-group" data-main-group="${escapeHtml(mainGroup)}" id="cat-group-${escapeHtml(catIdSlug)}" itemscope itemtype="https://schema.org/MenuSection">
      <header class="category-group-header">
        <h2 class="category-group-heading" itemprop="name">${escapeHtml(catLabel)}</h2>
        <span class="category-count-pill">${catDishes.length} ${catDishes.length === 1 ? 'item' : 'items'}</span>
      </header>
      <div class="dishes-cards-grid">
        ${catDishes.map((d) => renderDishCardHtml(d, false)).join('\n')}
      </div>
    </section>
  `;
});

const defaultTabLabel = defaultTab.label || 'All';
const initialHeadingLabel = isDefaultAll ? 'All Categories' : `${defaultTabLabel} Categories`;
const initialCategoryGridSection = `
  <section class="category-group-block" aria-label="${escapeHtml(initialHeadingLabel)}">
    <div class="category-group-header">
      <h2 class="category-group-heading">${escapeHtml(initialHeadingLabel)}</h2>
      <span class="category-count-pill">${initialTabCategoriesCount} ${initialTabCategoriesCount === 1 ? 'category' : 'categories'}</span>
    </div>
    <div class="dishes-cards-grid">
      ${initialTabCategoriesHtml}
    </div>
  </section>
`;
dishesGridHtml = `${initialCategoryGridSection}\n${dishesGridHtml}`;

// 4. Build Full Schema.org Menu JSON-LD
const menuDishCount = dishes.length;
const menuCatCount = categories.length;
const menuTitle = `Pure Veg Menu & Prices (${menuDishCount} Dishes) | Amol Veg Resto`;
const menuDescription = `Browse ${menuDishCount} pure veg dishes across ${menuCatCount} categories at Amol Veg Resto Solapur — Paneer, Punjabi, Malvani, Chinese, Tandoori, Pizza & Sandwiches (₹15–₹450).`;

const menuJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Restaurant",
      "@id": "https://amolvegresto.in/#restaurant",
      "name": "Amol Veg Resto",
      "alternateName": ["Amol Veg", "Amol Veg Solapur", "AMOL VEG RESTO", "Hotel Amol Veg"],
      "url": "https://amolvegresto.in/",
      "foundingDate": "1990",
      "telephone": RESTAURANT_PRIMARY_PHONE.replace(/\s+/g, ''),
      "priceRange": "₹₹",
      "acceptsReservations": true,
      "servesCuisine": [
        "Pure Vegetarian",
        "North Indian",
        "Punjabi",
        "Maharashtrian",
        "Malvani",
        "Indo-Chinese",
        "Tandoori",
        "Fast Food"
      ],
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Gala No 2, Plot 16/1, Markandeya Yantramag Sahakari Sanstha, Karnik Nagar Road, Near Uphar Bakery / Ashok Chowk",
        "addressLocality": "Solapur",
        "addressRegion": "Maharashtra",
        "postalCode": "413006",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 17.6681849,
        "longitude": 75.9245468
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          "opens": "11:00",
          "closes": "23:30"
        }
      ],
      "hasMap": "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
      "sameAs": [
        "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
        "https://www.google.co.in/maps/place/AMOL+VEG+RESTO/@17.6681849,75.9219719,17z/data=!4m6!3m5!1s0x3bc5db4d914959b3:0x9c4c696bccf3858e!8m2!3d17.6681849!4d75.9245468!16s%2Fg%2F11vbd_bryr"
      ],
      "hasMenu": "https://amolvegresto.in/menu/",
      "menu": "https://amolvegresto.in/menu/"
    },
    {
      "@type": "Menu",
      "@id": "https://amolvegresto.in/menu/#menu",
      "name": "Amol Veg Resto Complete Digital Menu",
      "url": "https://amolvegresto.in/menu/",
      "inLanguage": "en-IN",
      "hasMenuSection": categories.map((cat) => {
        const catLabel = typeof cat === 'string' ? cat : cat.name || cat.label;
        const catDishes = dishes.filter((d) => {
          const cName = typeof d.category === 'object' && d.category !== null ? d.category.name : d.category;
          return cName === catLabel;
        });
        return {
          "@type": "MenuSection",
          "name": catLabel,
          "hasMenuItem": catDishes.map((d) => ({
            "@type": "MenuItem",
            "name": d.name,
            "description": d.description || d.ingredient_note || (Array.isArray(d.ingredients) && d.ingredients.length ? `Made with ${d.ingredients.join(', ')}` : `${d.name} served fresh at Amol Veg Resto Solapur`),
            "suitableForDiet": "https://schema.org/VegetarianDiet",
            "offers": {
              "@type": "Offer",
              "price": String(d.price),
              "priceCurrency": "INR"
            }
          }))
        };
      })
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://amolvegresto.in/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Menu",
          "item": "https://amolvegresto.in/menu/"
        }
      ]
    }
  ]
};

// 5. Read template and generate public/menu/index.html
const templateSource = fs.existsSync(menuTemplatePath) ? menuTemplatePath : menuIndexPath;
let html = fs.readFileSync(templateSource, 'utf8');

const sharedTokensPath = path.resolve('src/styles/tokens.css');
const tokensSource = fs.existsSync(sharedTokensPath) ? fs.readFileSync(sharedTokensPath, 'utf8') : '';
const sharedTokensMatch = tokensSource.match(/\/\* === SHARED_DESIGN_TOKENS_START === \*\/[\s\S]*?\/\* === SHARED_DESIGN_TOKENS_END === \*\//);
if (sharedTokensMatch) {
  html = html.replace(
    /\/\* === SHARED_DESIGN_TOKENS_START === \*\/[\s\S]*?\/\* === SHARED_DESIGN_TOKENS_END === \*\//,
    () => sharedTokensMatch[0]
  );
}

html = html.replace(/<html[^>]*>/, '<html lang="en-IN">');

const headReplacements = `
  <title>${menuTitle}</title>
  <meta name="description" content="${menuDescription}">
  <meta name="keywords" content="Amol Veg Resto menu, Amol Veg Solapur prices, pure veg menu Solapur, Paneer Malvani price, Punjabi dishes Solapur, veg Chinese Solapur, tandoori roti naan Solapur, grill sandwich pizza Solapur">
  <link rel="canonical" href="https://amolvegresto.in/menu/">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#3A2118">
  <meta name="format-detection" content="telephone=yes">
  
  <!-- Open Graph -->
  <meta property="og:type" content="restaurant.menu">
  <meta property="og:title" content="${menuTitle}">
  <meta property="og:description" content="${menuDescription}">
  <meta property="og:url" content="https://amolvegresto.in/menu/">
  <meta property="og:site_name" content="Amol Veg Resto">
  <meta property="og:image" content="https://amolvegresto.in/images/hero-storefront.jpg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="720">
  <meta property="og:image:alt" content="Amol Veg Resto storefront and pure vegetarian menu in Solapur">
  <meta property="og:locale" content="en_IN">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${menuTitle}">
  <meta name="twitter:description" content="${menuDescription}">
  <meta name="twitter:image" content="https://amolvegresto.in/images/hero-storefront.jpg">
  <meta name="twitter:image:alt" content="Amol Veg Resto storefront in Solapur">
  
  <!-- Geo Tags -->
  <meta name="geo.region" content="IN-MH">
  <meta name="geo.placename" content="Solapur">
  <meta name="geo.position" content="17.6681849;75.9245468">
  <meta name="ICBM" content="17.6681849, 75.9245468">
  
  <!-- JSON-LD Structured Data -->
  <script type="application/ld+json">
${JSON.stringify(menuJsonLd, null, 2)}
  </script>
`;

html = html.replace(/<title>[\s\S]*?<\/title>/, '');
html = html.replace(/<meta name="description"[\s\S]*?>/, '');
html = html.replace('</head>', `${headReplacements}\n</head>`);

if (!html.includes('<h1 class="sr-only">')) {
  html = html.replace(
    '<div class="menu-sticky-control-bar">',
    `<h1 class="sr-only">Amol Veg Resto — Official Pure Veg Digital Menu & Prices (Solapur)</h1>
    <div class="menu-sticky-control-bar">`
  );
}

html = html.replace(
  '<div class="main-category-tabs-track" id="mainCategoryTrack"><!-- Rendered by prerender / JS --></div>',
  `<div class="main-category-tabs-track" id="mainCategoryTrack">${mainTabsHtml}</div>`
);

html = html.replace(
  '<div class="dishes-container" id="dishesGrid"></div>',
  `<div class="dishes-container" id="dishesGrid">${dishesGridHtml}</div>`
);

html = html.replace(
  /<p class="menu-disclaimer" id="menuDisclaimer">[\s\S]*?<\/p>/,
  `<p class="menu-disclaimer" id="menuDisclaimer">${escapeHtml(LEGAL_CONFIG.MENU_DISCLAIMER)}</p>`
);

html = html.replace('let allDishes = [];', () => 'let allDishes = ' + JSON.stringify(dishes) + ';');
html = html.replace('let categories = [];', () => 'let categories = ' + JSON.stringify(normalizedCats) + ';');
html = html.replace('let masterTags = [];', () => 'let masterTags = ' + JSON.stringify(DEFAULT_MASTER_TAGS) + ';');
if (menuData.buttons && Array.isArray(menuData.buttons)) {
  html = html.replace(/let menuActionButtons = \[\s*\{[\s\S]*?\}\s*\];/, () => 'let menuActionButtons = ' + JSON.stringify(menuData.buttons) + ';');
} else {
  // Also fallback keep existing buttons if modified in template
}

html = html.replace(
  /Showing <strong>\d+<\/strong> (?:items|categories)/,
  `Showing <strong>${initialTabCategoriesCount}</strong> ${initialTabCategoriesCount === 1 ? 'category' : 'categories'}`
);

fs.writeFileSync(menuIndexPath, html, 'utf8');
console.log(`Successfully prerendered public/menu/index.html with all ${dishes.length} dishes and JSON-LD schema! Size: ` + (fs.statSync(menuIndexPath).size / 1024).toFixed(1) + ' KB');
