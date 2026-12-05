import fs from 'fs';
import path from 'path';
import { LEGAL_CONFIG } from '../legal.config.js';

const menuDataPath = path.resolve('public/menu/restaurant_menu_data.json');
const menuTemplatePath = path.resolve('public/menu/index.template.html');
const menuIndexPath = path.resolve('public/menu/index.html');

const menuData = JSON.parse(fs.readFileSync(menuDataPath, 'utf8'));
const categories = menuData.categories || [];
const dishes = menuData.dishes || [];

console.log(`Prerendering ${categories.length} categories and ${dishes.length} dishes...`);

const MAIN_CATEGORY_DEFS = [
  {
    id: 'all',
    label: 'All',
    displayHtml: 'ALL',
    subCategories: [],
    icon: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2.5"/><rect x="18" y="5" width="9" height="9" rx="2.5"/><rect x="5" y="18" width="9" height="9" rx="2.5"/><rect x="18" y="18" width="9" height="9" rx="2.5"/></svg>`,
  },
  {
    id: 'fast_food',
    label: 'Fast Food',
    displayHtml: 'FAST<br>FOOD',
    subCategories: ['Grill Sandwich', 'Pizza', 'French Fries', 'Burger', 'Cold Coffee', 'Milk Shake', 'Brownie', 'Ice Cream & Cold Drinks'],
    icon: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 13C5.5 8.1 9.8 5.2 16 5.2C22.2 5.2 26.5 8.1 26.5 13H5.5Z"/><circle cx="12" cy="9.2" r="0.7" fill="currentColor" stroke="none"/><circle cx="16" cy="8.1" r="0.7" fill="currentColor" stroke="none"/><circle cx="20" cy="9.2" r="0.7" fill="currentColor" stroke="none"/><path d="M4.8 16Q7.3 14.2 9.8 16T14.8 16T19.8 16T24.8 16T27.2 16"/><rect x="5" y="18.6" width="22" height="3" rx="1.5"/><path d="M6.2 21.8H25.8V23.8C25.8 25.8 24.2 26.8 22.2 26.8H9.8C7.8 26.8 6.2 25.8 6.2 23.8V21.8Z"/></svg>`,
  },
  {
    id: 'starters',
    label: 'Starter',
    displayHtml: 'STARTER',
    subCategories: ['Starters', 'Paneer Starters', 'Tandoori Starters', 'Soup', 'Chinese'],
    icon: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.8 12.8L11 26.5H21L23.2 12.8"/><path d="M8.8 12.8Q16 15.1 23.2 12.8"/><path d="M9.6 12.8L8.4 7.8L10.8 7.3L12.1 13.2"/><path d="M12.4 13.3L12.1 6.2L14.5 6.1L14.7 13.6"/><path d="M15.1 13.6V5.5H17.5V13.6"/><path d="M17.9 13.6L18.1 6.1L20.5 6.3L20.2 13.2"/><path d="M20.5 13.1L21.7 7.4L23.9 7.9L22.6 12.8"/></svg>`,
  },
  {
    id: 'main_course',
    label: 'Main Course',
    displayHtml: 'MAIN<br>COURSE',
    subCategories: ['Main Course', 'Punjabi Dishes', 'Paneer Main Course', 'Kaju Special', 'Amol Special Dishes', 'Chinese Rice', 'Noodles', 'Rice', 'Raita', 'Bhartiya Roti', 'Tandoori Roti & Naan'],
    icon: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="8.2" r="1.7"/><path d="M5.5 22C5.5 15.1 10 10.2 16 10.2C22 10.2 26.5 15.1 26.5 22"/><path d="M19.2 13.4C21.5 14.5 23 16.6 23.4 19.2"/><rect x="3.8" y="22" width="24.4" height="3.2" rx="1.6"/></svg>`,
  },
];

function resolveMainGroup(subCatName) {
  const lower = String(subCatName || '').trim().toLowerCase();
  for (const def of MAIN_CATEGORY_DEFS) {
    if (def.id !== 'all' && def.subCategories.some((sc) => sc.toLowerCase() === lower)) {
      return def.id;
    }
  }
  if (/sandwich|pizza|fries|burger|fast|coffee|shake|brownie|ice cream|drink|dessert/.test(lower)) return 'fast_food';
  if (/starter|soup|tikka|kabab|chinese(?!\s*rice)/.test(lower)) return 'starters';
  return 'main_course';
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
const defaultMainGroup = 'all';
const mainTabsHtml = MAIN_CATEGORY_DEFS.map((def) => {
  const isActive = def.id === defaultMainGroup;
  const safeIdAttr = escapeHtml(escapeJsSingle(def.id));
  const safeLabel = escapeHtml(def.label);
  return `
    <div class="main-cat-wrapper ${isActive ? 'active' : ''}">
      <button
        type="button"
        class="main-cat-btn ${isActive ? 'active' : ''}"
        data-group="${escapeHtml(def.id)}"
        onclick="selectMainCategory('${safeIdAttr}')"
        aria-label="${safeLabel}"
        aria-pressed="${isActive}"
      >
        <div class="main-cat-icon">${def.icon}</div>
        <span class="main-cat-label">${def.displayHtml || safeLabel}</span>
      </button>
      <div class="main-cat-indicator" aria-hidden="true"></div>
    </div>
  `;
}).join('');

const normalizedCats = categories.map((c) => (typeof c === 'string' ? c : c.name || c.label || c.id));

// 3. Build Dishes Grid HTML (prerender all 24 categories for SEO crawlers; non-default initially hidden until interaction)
function renderDishCardHtml(d, isAboveFold = false) {
  const isSoldOut = d.is_available === 0 || d.is_available === false;
  const cardClasses = `menu-dish-card ${isSoldOut ? 'sold-out' : ''}`;
  const rawImg = d.images && d.images.length > 0 && d.images[0] ? d.images[0] : '/images/dish-placeholder.svg';
  const imgUrl = safeMediaUrl(rawImg, '/images/dish-placeholder.svg');

  let priceStr = `₹ ${Number(d.price) || 0}`;
  if (d.variants && d.variants.length > 0) {
    const lowest = Math.min(...d.variants.map((v) => Number(v.price) || 0));
    priceStr = `₹ ${lowest}+`;
  }

  const loadingAttr = isAboveFold ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" fetchpriority="auto"';
  const safeName = escapeHtml(d.name);
  const safeDesc = escapeHtml(d.description || `${d.name} prepared fresh with authentic spices at Amol Veg Resto.`);
  const safeIdAttr = escapeHtml(escapeJsSingle(d.id));

  return `
    <article class="${cardClasses}" onclick="openDish('${safeDishIdAttrHelper(safeIdAttr)}')" itemscope itemtype="https://schema.org/MenuItem">
      <div class="dish-card-image-box">
        <img src="${escapeHtml(imgUrl)}" alt="${safeName} at Amol Veg Resto Solapur" class="dish-card-img" ${loadingAttr} decoding="async" itemprop="image" onload="this.parentNode && this.parentNode.classList.add('loaded')" onerror="this.src='/images/dish-placeholder.svg'; this.parentNode && this.parentNode.classList.add('loaded')">
        ${isSoldOut ? '<span class="dish-soldout-badge">Sold Out</span>' : ''}
        <button type="button" class="dish-card-fullscreen-btn" onclick="event.stopPropagation(); openDishImageFullscreen('${safeIdAttr}')" aria-label="View ${safeName} image in full screen" title="View full screen">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
        </button>
      </div>
      <div class="dish-card-body">
        <h3 class="dish-card-title" itemprop="name">
          <span class="dish-veg-symbol" title="Pure Veg"><span class="dish-veg-symbol-dot"></span></span>
          <span class="dish-title-text">${safeName}</span>
        </h3>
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

let categoryCardsHtml = '';
let renderedCategoriesCount = 0;
let dishesGridHtml = '';
categories.forEach((cat) => {
  const catLabel = typeof cat === 'string' ? cat : cat.name || cat.label;
  const catId = typeof cat === 'string' ? cat : cat.id || cat.name;
  const catIdSlug = catLabel.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const mainGroup = resolveMainGroup(catLabel);

  const catDishes = dishes.filter((d) => {
    const cName = typeof d.category === 'object' && d.category !== null ? d.category.name : d.category;
    return cName === catLabel || d.category_id === catIdSlug || d.category_id === catId || d.category_id === catLabel;
  });

  if (catDishes.length === 0) return;

  renderedCategoriesCount++;
  const catObjImg = typeof cat === 'object' && cat !== null ? (cat.image_url || cat.image || '') : '';
  const firstDishWithImg = catDishes.find((d) => d.images && d.images.length > 0 && d.images[0] && !String(d.images[0]).includes('dish-placeholder'));
  const coverUrl = safeMediaUrl(catObjImg || (firstDishWithImg ? firstDishWithImg.images[0] : '/images/dish-placeholder.svg'));
  const loadingAttr = renderedCategoriesCount <= 10 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" fetchpriority="auto"';
  const safeCat = escapeHtml(catLabel);
  const safeCatAttr = escapeHtml(escapeJsSingle(catLabel));

  categoryCardsHtml += `
    <article class="menu-dish-card menu-category-card" role="button" tabindex="0" onclick="selectCategory('${safeCatAttr}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectCategory('${safeCatAttr}');}" aria-label="Open ${safeCat} category (${catDishes.length} items)">
      <div class="dish-card-image-box">
        <img src="${escapeHtml(coverUrl)}" alt="${safeCat} at Amol Veg Resto" class="dish-card-img" ${loadingAttr} decoding="async" onload="this.parentNode && this.parentNode.classList.add('loaded')" onerror="this.src='/images/dish-placeholder.svg'; this.parentNode && this.parentNode.classList.add('loaded')">
      </div>
      <div class="dish-card-body">
        <h3 class="dish-card-title category-card-title">
          <span class="dish-title-text">${safeCat}</span>
        </h3>
        <div class="dish-card-price category-card-cta">
          <span>${catDishes.length} ${catDishes.length === 1 ? 'Dish' : 'Dishes'}</span>
          <span class="category-card-arrow" aria-hidden="true">→</span>
        </div>
      </div>
    </article>
  `;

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

const initialCategoryGridSection = `
  <section class="category-group-block" aria-label="All Categories">
    <div class="category-group-header">
      <h2 class="category-group-heading">All Categories</h2>
      <span class="category-count-pill">${renderedCategoriesCount} categories</span>
    </div>
    <div class="dishes-cards-grid">
      ${categoryCardsHtml}
    </div>
  </section>
`;
dishesGridHtml = `${initialCategoryGridSection}\n${dishesGridHtml}`;

// 4. Build Full Schema.org Menu JSON-LD
const menuJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Restaurant",
      "@id": "https://amolvegresto.in/#restaurant",
      "name": "Amol Veg Resto",
      "alternateName": ["Amol Veg", "Amol Veg Solapur", "AMOL VEG RESTO"],
      "url": "https://amolvegresto.in/",
      "telephone": "+917249664983",
      "priceRange": "₹₹",
      "servesCuisine": [
        "Pure Vegetarian",
        "South Indian",
        "North Indian",
        "Punjabi",
        "Chinese",
        "Tandoori",
        "Maharashtrian",
        "Thali"
      ],
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Gala No 2, Plot 16/1, Markandeya Yantramag Sahakari Sanstha, Karnik Nagar Road, Near Uphar Bakery / Ashok Chowk, Sakhar Peth",
        "addressLocality": "Sakhar Peth",
        "addressRegion": "Maharashtra",
        "postalCode": "413006",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 17.6681849,
        "longitude": 75.9245468
      },
      "hasMap": "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
      "hasMenu": "https://amolvegresto.in/menu/"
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
            "description": d.description || `${d.name} served fresh at Amol Veg Resto Solapur`,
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

html = html.replace(/<html[^>]*>/, '<html lang="en-IN">');

const headReplacements = `
  <title>Digital Menu & Prices | Amol Veg Resto Solapur</title>
  <meta name="description" content="Explore 280+ pure vegetarian delicacies at Amol Veg Resto Solapur. Crisp dosas, rich thalis, paneer curries, sandwiches & Chinese. View latest rates.">
  <link rel="canonical" href="https://amolvegresto.in/menu/">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#FFF8F0">
  <meta name="format-detection" content="telephone=yes">
  
  <!-- Open Graph -->
  <meta property="og:type" content="restaurant.menu">
  <meta property="og:title" content="Digital Menu & Prices | Amol Veg Resto Solapur">
  <meta property="og:description" content="Explore 280+ pure vegetarian delicacies at Amol Veg Resto Solapur. Crisp dosas, rich thalis, paneer curries, sandwiches & Chinese. View latest rates.">
  <meta property="og:url" content="https://amolvegresto.in/menu/">
  <meta property="og:site_name" content="Amol Veg Resto">
  <meta property="og:image" content="https://amolvegresto.in/images/hero-dish-card.jpg">
  <meta property="og:image:alt" content="Amol Veg Resto Food Spread Solapur">
  <meta property="og:locale" content="en_IN">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Digital Menu & Prices | Amol Veg Resto Solapur">
  <meta name="twitter:description" content="Explore 280+ pure vegetarian delicacies at Amol Veg Resto Solapur. Crisp dosas, rich thalis, paneer curries, sandwiches & Chinese.">
  <meta name="twitter:image" content="https://amolvegresto.in/images/hero-dish-card.jpg">
  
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
if (menuData.buttons && Array.isArray(menuData.buttons)) {
  html = html.replace(/let menuActionButtons = \[\s*\{[\s\S]*?\}\s*\];/, () => 'let menuActionButtons = ' + JSON.stringify(menuData.buttons) + ';');
}

html = html.replace(
  /Showing <strong>\d+<\/strong> (?:items|categories)/,
  `Showing <strong>${renderedCategoriesCount}</strong> categories`
);

fs.writeFileSync(menuIndexPath, html, 'utf8');
console.log('Successfully prerendered public/menu/index.html with all 280 dishes and JSON-LD schema! Size: ' + (fs.statSync(menuIndexPath).size / 1024).toFixed(1) + ' KB');
