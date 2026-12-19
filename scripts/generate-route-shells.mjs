import fs from 'fs';
import path from 'path';
import { RESTAURANT_PRIMARY_PHONE, RESTAURANT_PRIMARY_PHONE_TEL, RESTAURANT_SECONDARY_PHONE } from '../legal.config.js';

const BASE_URL = 'https://amolvegresto.in';
const DEFAULT_OG_IMAGE = `${BASE_URL}/images/hero-storefront.jpg`;
const ADDRESS =
  'Gala No 2, Plot 16/1, Markandeya Yantramag Sahakari Sanstha, Karnik Nagar Road, Near Uphar Bakery / Ashok Chowk, Solapur, Maharashtra 413006';

const distIndexPath = path.resolve('dist/index.html');
if (!fs.existsSync(distIndexPath)) {
  console.error('[generate-route-shells] dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(distIndexPath, 'utf8');
const menuDataPath = path.resolve('public/menu/restaurant_menu_data.json');
const menuData = fs.existsSync(menuDataPath)
  ? JSON.parse(fs.readFileSync(menuDataPath, 'utf8'))
  : { categories: [], dishes: [] };
const dishCount = Array.isArray(menuData.dishes) ? menuData.dishes.length : 273;
const catCount = Array.isArray(menuData.categories) ? menuData.categories.length : 24;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeJsString(raw) {
  return raw
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, ' ')
    .replace(/\$\{RESTAURANT_PRIMARY_PHONE\}/g, RESTAURANT_PRIMARY_PHONE)
    .replace(/\$\{RESTAURANT_SECONDARY_PHONE\}/g, RESTAURANT_SECONDARY_PHONE)
    .trim();
}

function extractFaqItems() {
  const faqSrc = fs.readFileSync(path.resolve('src/components/FAQ/FAQ.tsx'), 'utf8');
  const startIdx = faqSrc.indexOf('export const FAQ_DATA');
  const endIdx = faqSrc.indexOf('export const ', startIdx + 10);
  const block = faqSrc.slice(startIdx, endIdx > startIdx ? endIdx : faqSrc.length);
  const items = [];
  const objRegex = /question:\s*(['`])((?:\\.|(?!\1)[\s\S])*)\1\s*,\s*answer:\s*(['`])((?:\\.|(?!\3)[\s\S])*)\3/g;
  let m;
  while ((m = objRegex.exec(block)) !== null) {
    items.push({
      question: unescapeJsString(m[2]),
      answer: unescapeJsString(m[4]),
    });
  }
  return items;
}

const faqItems = extractFaqItems();

function breadcrumb(name, routePath) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
      { '@type': 'ListItem', position: 2, name, item: `${BASE_URL}${routePath}` },
    ],
  };
}

const restaurantRef = { '@id': `${BASE_URL}/#restaurant` };

const navLinksHtml = `
    <nav aria-label="Primary pages" style="margin-top: 20px; font-size: 14px;">
      <a href="/" style="color: #3A2118; margin: 0 8px;">Home</a> ·
      <a href="/menu/" style="color: #3A2118; margin: 0 8px;">Menu</a> ·
      <a href="/about" style="color: #3A2118; margin: 0 8px;">About Us</a> ·
      <a href="/gallery" style="color: #3A2118; margin: 0 8px;">Gallery</a> ·
      <a href="/contact" style="color: #3A2118; margin: 0 8px;">Contact</a> ·
      <a href="/faq" style="color: #3A2118; margin: 0 8px;">FAQ</a>
    </nav>`;

const routeDefs = [
  {
    route: '/about',
    title: 'About Us | Amol Veg Resto Solapur (Since 1990)',
    description:
      'Discover the story of Amol Veg Resto in Solapur since 1990 — 100% pure vegetarian family dining, refined oil cooking, Jain options & warm hospitality.',
    keywords: 'about Amol Veg Resto, pure veg family restaurant Solapur, vegetarian dining since 1990, Ashok Chowk restaurant story',
    ogType: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage',
          '@id': `${BASE_URL}/about#webpage`,
          url: `${BASE_URL}/about`,
          name: 'About Us | Amol Veg Resto Solapur',
          inLanguage: 'en-IN',
          about: restaurantRef,
        },
        breadcrumb('About Us', '/about'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">About Amol Veg Resto — Solapur Since 1990</h1>
    <p style="font-size: 16px; line-height: 1.65; color: #6A5247;">Amol Veg Resto has served families in Solapur since 1990 with 100% pure vegetarian dining prepared in refined oil, offering Jain preparation upon request across ${dishCount} dishes and ${catCount} categories.</p>
    <p style="font-size: 14px; color: #6A5247;">Visit us at ${escapeHtml(ADDRESS)}. Open daily 11:00 AM – 11:30 PM. Call <a href="${RESTAURANT_PRIMARY_PHONE_TEL}" style="color: #3A2118;">${escapeHtml(RESTAURANT_PRIMARY_PHONE)}</a>.</p>
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/gallery',
    title: 'Photo Gallery | Amol Veg Resto Solapur',
    description:
      'Explore photos of Amol Veg Resto in Solapur — storefront, air-conditioned family dining halls, and comfortable seating near Ashok Chowk.',
    keywords: 'Amol Veg Resto photos, Amol Veg Solapur interior, AC family restaurant Solapur photos, Ashok Chowk dining hall',
    ogType: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ImageGallery',
          '@id': `${BASE_URL}/gallery#webpage`,
          url: `${BASE_URL}/gallery`,
          name: 'Amol Veg Resto Photo Gallery',
          inLanguage: 'en-IN',
          about: restaurantRef,
        },
        breadcrumb('Gallery', '/gallery'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">Photo Gallery — Amol Veg Resto Solapur</h1>
    <p style="font-size: 16px; line-height: 1.65; color: #6A5247;">View our storefront, clean air-conditioned family dining halls, and interior seating at Karnik Nagar Road near Ashok Chowk, Solapur.</p>
    <p style="font-size: 14px; color: #6A5247;"><a href="/menu/" style="color: #3A2118;">Browse all ${dishCount} pure veg dishes on our digital menu</a>.</p>
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/contact',
    title: 'Contact & Directions | Amol Veg Resto Solapur',
    description: `Visit Amol Veg Resto on Karnik Nagar Road near Ashok Chowk, Solapur. Open daily 11 AM–11:30 PM. Call ${RESTAURANT_PRIMARY_PHONE} for tables or takeaway.`,
    keywords: 'Amol Veg Resto contact number, Amol Veg Solapur address, restaurant near Ashok Chowk Solapur, Karnik Nagar pure veg phone',
    ogType: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ContactPage',
          '@id': `${BASE_URL}/contact#webpage`,
          url: `${BASE_URL}/contact`,
          name: 'Contact Amol Veg Resto Solapur',
          inLanguage: 'en-IN',
          about: restaurantRef,
        },
        breadcrumb('Contact', '/contact'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">Contact &amp; Directions — Amol Veg Resto</h1>
    <p style="font-size: 16px; line-height: 1.65; color: #6A5247;"><strong>Address:</strong> ${escapeHtml(ADDRESS)}</p>
    <p style="font-size: 16px; line-height: 1.65; color: #6A5247;"><strong>Phone:</strong> <a href="${RESTAURANT_PRIMARY_PHONE_TEL}" style="color: #3A2118;">${escapeHtml(RESTAURANT_PRIMARY_PHONE)}</a> · Secondary: ${escapeHtml(RESTAURANT_SECONDARY_PHONE)}</p>
    <p style="font-size: 16px; line-height: 1.65; color: #6A5247;"><strong>Hours:</strong> Monday – Sunday, 11:00 AM – 11:30 PM</p>
    <p style="font-size: 14px;"><a href="https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76" style="color: #3A2118;">Open directions in Google Maps</a></p>
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/faq',
    title: 'Frequently Asked Questions | Amol Veg Resto Solapur',
    description:
      'Quick answers about Amol Veg Resto Solapur — timings, pure-veg & Jain prep, AC family seating, parking, digital menu prices, and takeaway parcels.',
    keywords: 'Amol Veg Resto timings, Jain food Solapur, AC family dining Solapur, Amol Veg takeaway parcel, pure veg FAQ Solapur',
    ogType: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'FAQPage',
          '@id': `${BASE_URL}/faq#faq`,
          url: `${BASE_URL}/faq`,
          inLanguage: 'en-IN',
          mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
        breadcrumb('FAQ', '/faq'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">Frequently Asked Questions — Amol Veg Resto</h1>
    ${faqItems
      .map(
        (item) => `
    <section style="margin-top: 16px; border-bottom: 1px solid #E5D8C7; padding-bottom: 12px;">
      <h2 style="font-size: 17px; font-weight: 600; margin-bottom: 6px;">${escapeHtml(item.question)}</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #6A5247;">${escapeHtml(item.answer)}</p>
    </section>`
      )
      .join('')}
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/privacy-policy',
    title: 'Privacy Policy | Amol Veg Resto Solapur',
    description: 'Privacy policy for Amol Veg Resto website, digital menu, and QR services in Solapur.',
    keywords: 'Amol Veg Resto privacy policy',
    ogType: 'website',
    robots: 'index, follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${BASE_URL}/privacy-policy#webpage`,
          url: `${BASE_URL}/privacy-policy`,
          name: 'Privacy Policy | Amol Veg Resto Solapur',
          inLanguage: 'en-IN',
        },
        breadcrumb('Privacy Policy', '/privacy-policy'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">Privacy Policy — Amol Veg Resto</h1>
    <p style="font-size: 15px; color: #6A5247;">Amol Veg Resto respects guest privacy. Public browsing and QR menu scans do not store your name or payment details.</p>
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/terms-and-conditions',
    title: 'Terms & Conditions | Amol Veg Resto Solapur',
    description: 'Terms and conditions for Amol Veg Resto digital menu, dining guidelines, and takeaway policies in Solapur.',
    keywords: 'Amol Veg Resto terms and conditions',
    ogType: 'website',
    robots: 'index, follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${BASE_URL}/terms-and-conditions#webpage`,
          url: `${BASE_URL}/terms-and-conditions`,
          name: 'Terms & Conditions | Amol Veg Resto Solapur',
          inLanguage: 'en-IN',
        },
        breadcrumb('Terms & Conditions', '/terms-and-conditions'),
      ],
    },
    noscript: `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 32px; font-weight: 600;">Terms &amp; Conditions — Amol Veg Resto</h1>
    <p style="font-size: 15px; color: #6A5247;">All prices are in INR; A/C seating carries a 10% extra charge. Menu availability is subject to daily kitchen prep.</p>
    ${navLinksHtml}
  </main>`,
  },
  {
    route: '/review',
    title: 'Share Your Review | Amol Veg Resto',
    description: 'Share your dining feedback for Amol Veg Resto, Solapur.',
    keywords: '',
    ogType: 'website',
    robots: 'noindex, nofollow, noarchive',
    jsonLd: null,
    noscript: `
  <main style="max-width: 720px; margin: 0 auto; padding: 36px 24px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #FAF5EE; color: #24150F;">
    <h1>Share Your Review — Amol Veg Resto</h1>
    <p>Enable JavaScript to use the quick review assistant, or visit Google Maps directly.</p>
  </main>`,
  },
  {
    route: '/admin',
    title: 'Admin Portal | Amol Veg Resto',
    description: 'Private management console for Amol Veg Resto.',
    keywords: '',
    ogType: 'website',
    robots: 'noindex, nofollow, noarchive',
    jsonLd: null,
    noscript: `
  <main style="max-width: 720px; margin: 0 auto; padding: 36px 24px; font-family: system-ui, sans-serif;">
    <h1>Amol Veg Resto Admin Portal</h1>
    <p>Authentication and JavaScript are required.</p>
  </main>`,
  },
];

function replaceTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

for (const def of routeDefs) {
  const canonicalUrl = `${BASE_URL}${def.route}`;
  let html = baseHtml;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(def.title)}</title>`);
  html = replaceTag(
    html,
    /<meta name="description" content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(def.description)}" />`
  );
  if (def.keywords) {
    html = replaceTag(
      html,
      /<meta name="keywords" content="[^"]*"\s*\/>/,
      `<meta name="keywords" content="${escapeHtml(def.keywords)}" />`
    );
  } else {
    html = html.replace(/\s*<meta name="keywords" content="[^"]*"\s*\/>\r?\n?/, '\n');
  }
  html = replaceTag(
    html,
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = replaceTag(
    html,
    /<meta name="robots" content="[^"]*"\s*\/>/,
    `<meta name="robots" content="${def.robots}" />`
  );
  html = replaceTag(
    html,
    /<meta property="og:type" content="[^"]*"\s*\/>/,
    `<meta property="og:type" content="${def.ogType}" />`
  );
  html = replaceTag(
    html,
    /<meta property="og:title" content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(def.title)}" />`
  );
  html = replaceTag(
    html,
    /<meta property="og:description" content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(def.description)}" />`
  );
  html = replaceTag(
    html,
    /<meta property="og:url" content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = replaceTag(
    html,
    /<meta property="og:image" content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${DEFAULT_OG_IMAGE}" />`
  );
  html = replaceTag(
    html,
    /<meta name="twitter:title" content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(def.title)}" />`
  );
  html = replaceTag(
    html,
    /<meta name="twitter:description" content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(def.description)}" />`
  );
  html = replaceTag(
    html,
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>\n${def.noscript}\n    </noscript>`
  );

  // Drop homepage hero frame preload on sub-routes to save bandwidth & improve LCP
  html = html.replace(/\s*<!-- Preload Hero LCP Frame -->\r?\n\s*<link rel="preload"[^>]*ezgif-frame-001\.webp[^>]*>\r?\n?/, '\n');

  // Swap JSON-LD block cleanly
  if (def.jsonLd) {
    html = replaceTag(
      html,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">\n${JSON.stringify(def.jsonLd, null, 2)}\n    </script>`
    );
  } else {
    html = html.replace(/\s*<!-- Schema\.org JSON-LD[\s\S]*?<\/script>/, '');
  }

  const outDir = path.resolve('dist', def.route.replace(/^\/+/, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

console.log(`Generated ${routeDefs.length} prerendered route shells in dist/ (FAQ entries: ${faqItems.length}).`);
