import fs from 'fs';
import path from 'path';
import { RESTAURANT_PRIMARY_PHONE, RESTAURANT_PRIMARY_PHONE_TEL } from '../legal.config.js';

const indexPath = path.resolve('index.html');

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
      "url": "https://amolvegresto.in/",
      "logo": "https://amolvegresto.in/logo.png",
      "image": [
        "https://amolvegresto.in/images/hero-dish-card.jpg",
        "https://amolvegresto.in/images/footer-illustration.jpg",
        "https://amolvegresto.in/images/hero-storefront.jpg"
      ],
      "telephone": RESTAURANT_PRIMARY_PHONE.replace(/\s+/g, ''),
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
      "acceptsReservations": "true",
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
      "sameAs": [
        "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
        "https://www.google.co.in/maps/place/AMOL+VEG+RESTO/@17.6681849,75.9219719,17z/data=!4m6!3m5!1s0x3bc5db4d914959b3:0x9c4c696bccf3858e!8m2!3d17.6681849!4d75.9245468!16s%2Fg%2F11vbd_bryr"
      ],
      "areaServed": {
        "@type": "AdministrativeArea",
        "name": "Solapur"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://amolvegresto.in/#website",
      "name": "Amol Veg Resto",
      "url": "https://amolvegresto.in/",
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://amolvegresto.in/menu/?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "Organization",
      "@id": "https://amolvegresto.in/#organization",
      "name": "Amol Veg Resto",
      "url": "https://amolvegresto.in/",
      "logo": "https://amolvegresto.in/logo.png"
    }
  ]
};

const prerenderedShell = `
  <div style="padding: 32px 24px; text-align: center; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background-color: #FAF5EE; color: #24150F;">
    <h1 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 34px; font-weight: 600; margin-bottom: 12px;">Amol Veg Resto — Pure Vegetarian Restaurant in Solapur</h1>
    <p style="font-size: 16px; margin-bottom: 20px; color: #6A5247;">Authentic South Indian, Punjabi, Chinese & Maharashtrian Thalis in Solapur since 1990.</p>
    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
      <a href="/menu/" style="background: #3A2118; color: #FFF8F0; border: 1px solid #3A2118; padding: 11px 22px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600;">Explore Menu</a>
      <a href="${RESTAURANT_PRIMARY_PHONE_TEL}" style="background: #FFFFFF; color: #24150F; border: 1px solid #E5D8C7; padding: 11px 22px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600;">Call: ${RESTAURANT_PRIMARY_PHONE}</a>
    </div>
  </div>
`;

const updatedHtml = `<!DOCTYPE html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Amol Veg Resto | Best Pure Veg Restaurant in Solapur</title>
    <meta name="description" content="Looking for authentic pure veg food in Solapur? Amol Veg Resto serves fresh South Indian, Punjabi, Chinese & Thalis. Call ${RESTAURANT_PRIMARY_PHONE}." />
    <link rel="canonical" href="https://amolvegresto.in/" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="theme-color" content="#3A2118" />
    <meta name="format-detection" content="telephone=yes" />

    <!-- Open Graph -->
    <meta property="og:type" content="restaurant.restaurant" />
    <meta property="og:title" content="Amol Veg Resto | Best Pure Veg Restaurant in Solapur" />
    <meta property="og:description" content="Authentic pure vegetarian restaurant in Solapur. South Indian breakfast, Maharashtrian & Punjabi thalis, Chinese, paneer specials & filter coffee." />
    <meta property="og:url" content="https://amolvegresto.in/" />
    <meta property="og:site_name" content="Amol Veg Resto" />
    <meta property="og:image" content="https://amolvegresto.in/images/hero-dish-card.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Authentic Pure Vegetarian Food Spread at Amol Veg Resto Solapur" />
    <meta property="og:locale" content="en_IN" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Amol Veg Resto | Best Pure Veg Restaurant in Solapur" />
    <meta name="twitter:description" content="Authentic pure vegetarian restaurant in Solapur. Fresh South Indian, Punjabi, Chinese & Thalis. Call ${RESTAURANT_PRIMARY_PHONE}." />
    <meta name="twitter:image" content="https://amolvegresto.in/images/hero-dish-card.jpg" />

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
console.log('Successfully updated index.html with FAANG-standard metadata, JSON-LD, and prerendered HTML shell!');
