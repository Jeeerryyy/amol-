import fs from 'fs';
import path from 'path';
import { RESTAURANT_PRIMARY_PHONE, RESTAURANT_PRIMARY_PHONE_TEL, RESTAURANT_SECONDARY_PHONE } from '../legal.config.js';

const indexPath = path.resolve('index.html');
const menuDataPath = path.resolve('public/menu/restaurant_menu_data.json');
const menuData = fs.existsSync(menuDataPath)
  ? JSON.parse(fs.readFileSync(menuDataPath, 'utf8'))
  : { categories: [], dishes: [] };
const dishCount = Array.isArray(menuData.dishes) ? menuData.dishes.length : 273;
const catCount = Array.isArray(menuData.categories) ? menuData.categories.length : 24;

const homeDescription = `100% pure veg restaurant in Solapur near Ashok Chowk. Paneer, Punjabi, Malvani, Chinese, Tandoori, pizza & sandwiches. Open 11 AM–11:30 PM. Call ${RESTAURANT_PRIMARY_PHONE}.`;

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Restaurant",
      "@id": "https://amolvegresto.in/#restaurant",
      "name": "Amol Veg Resto",
      "alternateName": [
        "Amol Veg",
        "Amol Veg Solapur",
        "AMOL VEG RESTO",
        "Hotel Amol Veg"
      ],
      "description": `100% pure vegetarian family restaurant in Solapur since 1990 serving ${dishCount} dishes across ${catCount} categories including Punjabi, Paneer, Malvani, Tandoori, Indo-Chinese, Grill Sandwiches, Pizzas, and Cold Coffee.`,
      "url": "https://amolvegresto.in/",
      "logo": "https://amolvegresto.in/logo.png",
      "image": [
        "https://amolvegresto.in/images/hero-storefront.jpg",
        "https://amolvegresto.in/images/hero-dish-card.jpg",
        "https://amolvegresto.in/images/footer-illustration.jpg"
      ],
      "foundingDate": "1990",
      "telephone": RESTAURANT_PRIMARY_PHONE.replace(/\s+/g, ''),
      "priceRange": "₹₹",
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
      "knowsAbout": [
        "Pure Vegetarian Dining in Solapur",
        "Jain Vegetarian Food",
        "Punjabi Paneer Curries",
        "Malvani Veg Handi",
        "Indo-Chinese Starters",
        "Tandoori Platters and Naan"
      ],
      "acceptsReservations": true,
      "currenciesAccepted": "INR",
      "paymentAccepted": "Cash, UPI, Credit Card, Debit Card",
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
      "hasMap": "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ],
          "opens": "11:00",
          "closes": "23:30"
        }
      ],
      "hasMenu": "https://amolvegresto.in/menu/",
      "menu": "https://amolvegresto.in/menu/",
      "parentOrganization": {
        "@id": "https://amolvegresto.in/#organization"
      },
      "sameAs": [
        "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
        "https://www.google.co.in/maps/place/AMOL+VEG+RESTO/@17.6681849,75.9219719,17z/data=!4m6!3m5!1s0x3bc5db4d914959b3:0x9c4c696bccf3858e!8m2!3d17.6681849!4d75.9245468!16s%2Fg%2F11vbd_bryr"
      ],
      "areaServed": [
        {
          "@type": "City",
          "name": "Solapur"
        },
        {
          "@type": "Place",
          "name": "Ashok Chowk, Solapur"
        },
        {
          "@type": "Place",
          "name": "Karnik Nagar, Solapur"
        }
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://amolvegresto.in/#website",
      "name": "Amol Veg Resto",
      "url": "https://amolvegresto.in/",
      "inLanguage": "en-IN",
      "publisher": {
        "@id": "https://amolvegresto.in/#organization"
      }
    },
    {
      "@type": "Organization",
      "@id": "https://amolvegresto.in/#organization",
      "name": "Amol Veg Resto",
      "url": "https://amolvegresto.in/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://amolvegresto.in/logo.png"
      },
      "contactPoint": [
        {
          "@type": "ContactPoint",
          "telephone": RESTAURANT_PRIMARY_PHONE.replace(/\s+/g, ''),
          "contactType": "reservations",
          "areaServed": "IN",
          "availableLanguage": ["English", "Marathi", "Hindi"]
        },
        {
          "@type": "ContactPoint",
          "telephone": RESTAURANT_SECONDARY_PHONE.replace(/\s+/g, ''),
          "contactType": "customer service",
          "areaServed": "IN",
          "availableLanguage": ["English", "Marathi", "Hindi"]
        }
      ]
    }
  ]
};

const prerenderedShell = `
  <main style="max-width: 820px; margin: 0 auto; padding: 36px 24px; text-align: center; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background-color: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 34px; font-weight: 600; margin-bottom: 12px;">Amol Veg Resto — Pure Vegetarian Restaurant in Solapur</h1>
    <p style="font-size: 16px; line-height: 1.6; margin-bottom: 16px; color: #6A5247;">Serving Solapur since 1990 with ${dishCount} pure vegetarian dishes across ${catCount} categories: Paneer &amp; Punjabi curries, Amol Special Malvani gravies, Tandoori starters &amp; breads, Indo-Chinese wok dishes, Veg Hyderabadi Biryani, Grill Sandwiches, Pizzas, Burgers, Cold Coffee, and Milk Shakes.</p>
    <p style="font-size: 14px; margin-bottom: 20px; color: #6A5247;"><strong>Address:</strong> Gala No 2, Plot 16/1, Karnik Nagar Road, Near Uphar Bakery &amp; Ashok Chowk, Solapur, Maharashtra 413006 · <strong>Hours:</strong> 11:00 AM – 11:30 PM (Daily)</p>
    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-bottom: 20px;">
      <a href="/menu/" style="background: #3A2118; color: #FFF8F0; border: 1px solid #3A2118; padding: 11px 22px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600;">Explore Full Menu</a>
      <a href="${RESTAURANT_PRIMARY_PHONE_TEL}" style="background: #FFFFFF; color: #24150F; border: 1px solid #E5D8C7; padding: 11px 22px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600;">Call: ${RESTAURANT_PRIMARY_PHONE}</a>
    </div>
    <nav aria-label="Primary pages" style="font-size: 14px;">
      <a href="/about" style="color: #3A2118; margin: 0 8px;">About Us</a> ·
      <a href="/gallery" style="color: #3A2118; margin: 0 8px;">Gallery</a> ·
      <a href="/contact" style="color: #3A2118; margin: 0 8px;">Contact</a> ·
      <a href="/faq" style="color: #3A2118; margin: 0 8px;">FAQ</a>
    </nav>
  </main>
`;

const updatedHtml = `<!DOCTYPE html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Amol Veg Resto | Best Pure Veg Restaurant in Solapur</title>
    <meta name="description" content="${homeDescription}" />
    <meta name="keywords" content="Amol Veg Resto, pure veg restaurant in Solapur, best veg restaurant Solapur, Ashok Chowk restaurant, Karnik Nagar food, family restaurant Solapur, Jain food Solapur, Paneer Malvani Solapur, veg Chinese Solapur" />
    <link rel="canonical" href="https://amolvegresto.in/" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="theme-color" content="#3A2118" />
    <meta name="format-detection" content="telephone=yes" />

    <!-- Open Graph -->
    <meta property="og:type" content="restaurant.restaurant" />
    <meta property="og:title" content="Amol Veg Resto | Best Pure Veg Restaurant in Solapur" />
    <meta property="og:description" content="100% pure vegetarian family restaurant in Solapur since 1990. Punjabi &amp; Paneer curries, Malvani specials, Tandoori, Chinese, pizza &amp; sandwiches." />
    <meta property="og:url" content="https://amolvegresto.in/" />
    <meta property="og:site_name" content="Amol Veg Resto" />
    <meta property="og:image" content="https://amolvegresto.in/images/hero-storefront.jpg" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="720" />
    <meta property="og:image:alt" content="Amol Veg Resto storefront on Karnik Nagar Road near Ashok Chowk, Solapur" />
    <meta property="og:locale" content="en_IN" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Amol Veg Resto | Best Pure Veg Restaurant in Solapur" />
    <meta name="twitter:description" content="${homeDescription}" />
    <meta name="twitter:image" content="https://amolvegresto.in/images/hero-storefront.jpg" />
    <meta name="twitter:image:alt" content="Amol Veg Resto storefront in Solapur" />

    <!-- Geo Tags -->
    <meta name="geo.region" content="IN-MH" />
    <meta name="geo.placename" content="Solapur" />
    <meta name="geo.position" content="17.6681849;75.9245468" />
    <meta name="ICBM" content="17.6681849, 75.9245468" />

    <!-- Search Engine Verification (injected from environment when configured) -->
${process.env.GOOGLE_SITE_VERIFICATION ? `    <meta name="google-site-verification" content="${process.env.GOOGLE_SITE_VERIFICATION.replace(/"/g, '&quot;')}" />\n` : ''}${process.env.BING_SITE_VERIFICATION ? `    <meta name="msvalidate.01" content="${process.env.BING_SITE_VERIFICATION.replace(/"/g, '&quot;')}" />\n` : ''}
    <!-- Favicon & Brand Icons -->
    <link rel="icon" type="image/x-icon" href="/favicon.ico" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="icon" type="image/png" href="/logo.png" />

    <!-- Fonts & CDN: Preconnect & Async Load -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="preconnect" href="https://res.cloudinary.com" crossorigin />
    <link rel="dns-prefetch" href="https://res.cloudinary.com" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" />

    <!-- Preload Hero LCP Frame -->
    <link rel="preload" as="image" href="/hero-frames/ezgif-frame-001.webp" fetchpriority="high" />

    <style>
      html, body {
        background-color: #F7F5F0;
        color: #1A201D;
        margin: 0;
        padding: 0;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <noscript>
${prerenderedShell}
    </noscript>
    <script src="/haptics.js" defer></script>
    <script type="module" src="/src/main.tsx"></script>
    <!-- Schema.org JSON-LD Graph at end of body for non-blocking parser discovery -->
    <script type="application/ld+json">
${JSON.stringify(homeJsonLd, null, 2)}
    </script>
  </body>
</html>
`;

fs.writeFileSync(indexPath, updatedHtml, 'utf8');
console.log(`Successfully updated index.html for amolvegresto.in (${dishCount} dishes / ${catCount} categories)!`);
