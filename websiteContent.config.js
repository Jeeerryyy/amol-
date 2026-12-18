/**
 * Centralized defaults & normalizers for editable Homepage and About Page sections.
 * Shared across frontend UI, Admin Portal, backend validation, database seeding & fallbacks.
 */

export const DEFAULT_HOME_SHOWCASE = {
  badge: 'Dine-In & Gallery',
  heading: 'Inside Our Kitchen & Hall',
  subtext: 'Real plates from Solapur, crisp tandoori spreads, and spotless AC dining.',
  buttonText: 'View Gallery',
  buttonLink: '/gallery',
  items: [
    {
      id: 'strip-1',
      title: 'Rich Paneer Gravies',
      caption: 'Rich Paneer Gravies',
      alt_text: 'Steaming rich Paneer Butter Masala bowl served at Amol Veg Resto',
      image_url:
        'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp',
      public_id: null,
    },
    {
      id: 'strip-2',
      title: 'Solapur Landmark',
      caption: 'Solapur Landmark',
      alt_text: 'Amol Veg Resto storefront facade in Solapur',
      image_url: '/images/hero-storefront.jpg',
      public_id: null,
    },
    {
      id: 'strip-3',
      title: 'Crispy Pure-Veg Grill',
      caption: 'Crispy Pure-Veg Grill',
      alt_text: 'Golden crispy pure vegetarian paneer burger with cheese',
      image_url:
        'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408400/amol-veg-resto/dishes/burger/crispy-paneer-burger.webp',
      public_id: null,
    },
  ],
};

export const DEFAULT_PURE_VEG_BANNER = {
  eyebrow: 'Amol Veg Resto',
  headingLine1: 'Pure Veg Dining',
  headingLine2Prefix: 'in',
  headingHighlight: 'Solapur',
  description: 'A variety of delicious vegetarian dishes, freshly prepared and served with care.',
  buttonText: 'View Menu',
  buttonLink: '/menu/',
  fallbackImageUrl: '/images/hero-dish-card.jpg',
  fallbackPublicId: null,
  images: [
    {
      id: 'pv-1',
      url: '/images/hero-dish-card.jpg',
      public_id: null,
      alt_text:
        'Steaming rich Paneer Butter Masala curry served in a hammered copper handi at Amol Veg Resto',
    },
  ],
};

export const DEFAULT_ABOUT_HERO = {
  intervalMs: 1800,
  fallbackImageUrl: '/images/hero-storefront.jpg',
  slides: [
    {
      id: 'branch-1',
      url: '/images/hero-storefront.jpg',
      public_id: null,
      alt_text: 'Amol Veg Resto Main Branch storefront in Solapur',
      caption: 'Main Branch · Karnik Nagar Road',
    },
    {
      id: 'branch-2',
      url: '/images/hero-dish-card.jpg',
      public_id: null,
      alt_text: 'Pure vegetarian signature handi curries prepared fresh at Amol Veg Resto',
      caption: 'Signature Kitchen · Freshly Prepared',
    },
    {
      id: 'branch-3',
      url: '/images/footer-illustration.jpg',
      public_id: null,
      alt_text: 'Solapur pure vegetarian dining tradition at Amol Veg Resto',
      caption: 'Solapur Heritage · Serving Since 1990',
    },
  ],
};

export const DEFAULT_ABOUT_STORY = {
  eyebrow: 'From Our Kitchen Table',
  headingPrefix: 'From',
  headingHighlight: 'Our Owner',
  narrative:
    'Starting as a dedicated family eatery in Solapur, our mission has remained steadfast: welcoming every guest with heartfelt warmth and preparing meals that bring the pure comfort of home-cooked goodness.',
  quote:
    'The idea behind Amol Veg Resto has always been simple — to serve pure vegetarian food that is fresh, tasty and made with care.',
  author: 'Amol',
  authorRole: 'Founder · Amol Veg Resto',
  image_url: '/images/hero-dish-card.jpg',
  image_public_id: null,
  alt_text: 'Freshly prepared vegetarian dishes at Amol Veg Resto',
  fallbackImageUrl: '/images/hero-dish-card.jpg',
};

export const DEFAULT_NAV_EXPLORE = {
  badgeLeft: '100% Pure Vegetarian · Since 1990',
  badgeRight: 'Solapur Favourite',
  image_url: '/images/hero-dish-card.jpg',
  image_public_id: null,
  alt_text: 'Steaming Pure Vegetarian Paneer Gravy and Tandoor Roti at Amol Veg Resto',
  fallbackImageUrl: '/images/hero-dish-card.jpg',
  heading: "Solapur's Family Table",
  address:
    'Gala No 2, Plot 16/1, Karnik Nagar Road, Near Ashok Chowk, Solapur, Maharashtra - 413006',
  buttonText: 'Explore 280+ Menu',
  buttonLink: '/menu/',
  phone: '+91 72496 64983',
};

function cleanStr(val, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val;
}

export function normalizeHomeShowcase(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const hasItemsArray = Array.isArray(src.items);
  const rawItems = hasItemsArray ? src.items : DEFAULT_HOME_SHOWCASE.items;
  return {
    badge: cleanStr(src.badge, DEFAULT_HOME_SHOWCASE.badge),
    heading: cleanStr(src.heading, DEFAULT_HOME_SHOWCASE.heading),
    subtext: cleanStr(src.subtext, DEFAULT_HOME_SHOWCASE.subtext),
    buttonText: cleanStr(src.buttonText, DEFAULT_HOME_SHOWCASE.buttonText),
    buttonLink: cleanStr(src.buttonLink, DEFAULT_HOME_SHOWCASE.buttonLink) || '/gallery',
    items: rawItems
      .filter((item) => item && typeof item === 'object' && cleanStr(item.image_url).trim())
      .map((item, idx) => ({
        id: cleanStr(item.id).trim() || `hs-${idx + 1}`,
        title: cleanStr(item.title, cleanStr(item.caption)).trim(),
        caption: cleanStr(item.caption, cleanStr(item.title)).trim(),
        alt_text: cleanStr(item.alt_text, cleanStr(item.caption || item.title || 'Amol Veg Resto showcase photo')).trim(),
        image_url: cleanStr(item.image_url).trim(),
        public_id: typeof item.public_id === 'string' && item.public_id.trim() ? item.public_id.trim() : null,
      })),
  };
}

export function normalizePureVegBanner(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const hasImagesArray = Array.isArray(src.images);
  const rawImages = hasImagesArray ? src.images : DEFAULT_PURE_VEG_BANNER.images;
  return {
    eyebrow: cleanStr(src.eyebrow, DEFAULT_PURE_VEG_BANNER.eyebrow),
    headingLine1: cleanStr(src.headingLine1, DEFAULT_PURE_VEG_BANNER.headingLine1),
    headingLine2Prefix: cleanStr(src.headingLine2Prefix, DEFAULT_PURE_VEG_BANNER.headingLine2Prefix),
    headingHighlight: cleanStr(src.headingHighlight, DEFAULT_PURE_VEG_BANNER.headingHighlight),
    description: cleanStr(src.description, DEFAULT_PURE_VEG_BANNER.description),
    buttonText: cleanStr(src.buttonText, DEFAULT_PURE_VEG_BANNER.buttonText) || 'View Menu',
    buttonLink: cleanStr(src.buttonLink, DEFAULT_PURE_VEG_BANNER.buttonLink) || '/menu/',
    fallbackImageUrl:
      cleanStr(src.fallbackImageUrl, DEFAULT_PURE_VEG_BANNER.fallbackImageUrl).trim() ||
      DEFAULT_PURE_VEG_BANNER.fallbackImageUrl,
    fallbackPublicId:
      typeof src.fallbackPublicId === 'string' && src.fallbackPublicId.trim()
        ? src.fallbackPublicId.trim()
        : null,
    images: rawImages
      .filter((img) => img && typeof img === 'object' && cleanStr(img.url).trim())
      .map((img, idx) => ({
        id: cleanStr(img.id).trim() || `pv-${idx + 1}`,
        url: cleanStr(img.url).trim(),
        public_id: typeof img.public_id === 'string' && img.public_id.trim() ? img.public_id.trim() : null,
        alt_text: cleanStr(img.alt_text, 'Fresh pure vegetarian delicacies at Amol Veg Resto').trim(),
      })),
  };
}

export function normalizeAboutHero(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const hasSlidesArray = Array.isArray(src.slides);
  const rawSlides = hasSlidesArray ? src.slides : DEFAULT_ABOUT_HERO.slides;
  const parsedInterval = Number(src.intervalMs);
  const intervalMs =
    Number.isFinite(parsedInterval) && parsedInterval >= 1000 && parsedInterval <= 10000
      ? Math.round(parsedInterval)
      : DEFAULT_ABOUT_HERO.intervalMs;

  return {
    intervalMs,
    fallbackImageUrl:
      cleanStr(src.fallbackImageUrl, DEFAULT_ABOUT_HERO.fallbackImageUrl).trim() ||
      DEFAULT_ABOUT_HERO.fallbackImageUrl,
    slides: rawSlides
      .filter((s) => s && typeof s === 'object' && cleanStr(s.url).trim())
      .map((s, idx) => ({
        id: cleanStr(s.id).trim() || `branch-${idx + 1}`,
        url: cleanStr(s.url).trim(),
        public_id: typeof s.public_id === 'string' && s.public_id.trim() ? s.public_id.trim() : null,
        alt_text: cleanStr(s.alt_text, `Amol Veg Resto branch ${idx + 1}`).trim(),
        caption: cleanStr(s.caption).trim(),
      })),
  };
}

export function normalizeAboutStory(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallbackImg =
    cleanStr(src.fallbackImageUrl, DEFAULT_ABOUT_STORY.fallbackImageUrl).trim() ||
    DEFAULT_ABOUT_STORY.fallbackImageUrl;
  return {
    eyebrow: cleanStr(src.eyebrow, DEFAULT_ABOUT_STORY.eyebrow),
    headingPrefix: cleanStr(src.headingPrefix, DEFAULT_ABOUT_STORY.headingPrefix),
    headingHighlight: cleanStr(src.headingHighlight, DEFAULT_ABOUT_STORY.headingHighlight),
    narrative: cleanStr(src.narrative, DEFAULT_ABOUT_STORY.narrative),
    quote: cleanStr(src.quote, DEFAULT_ABOUT_STORY.quote),
    author: cleanStr(src.author, DEFAULT_ABOUT_STORY.author),
    authorRole: cleanStr(src.authorRole, DEFAULT_ABOUT_STORY.authorRole),
    image_url:
      src.image_url !== undefined ? cleanStr(src.image_url).trim() : DEFAULT_ABOUT_STORY.image_url,
    image_public_id:
      typeof src.image_public_id === 'string' && src.image_public_id.trim()
        ? src.image_public_id.trim()
        : null,
    alt_text:
      src.alt_text !== undefined ? cleanStr(src.alt_text).trim() : DEFAULT_ABOUT_STORY.alt_text,
    fallbackImageUrl: fallbackImg,
  };
}

export function normalizeNavExplore(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallbackImg =
    cleanStr(src.fallbackImageUrl, DEFAULT_NAV_EXPLORE.fallbackImageUrl).trim() ||
    DEFAULT_NAV_EXPLORE.fallbackImageUrl;
  return {
    badgeLeft: cleanStr(src.badgeLeft, DEFAULT_NAV_EXPLORE.badgeLeft),
    badgeRight: cleanStr(src.badgeRight, DEFAULT_NAV_EXPLORE.badgeRight),
    image_url:
      src.image_url !== undefined ? cleanStr(src.image_url).trim() : DEFAULT_NAV_EXPLORE.image_url,
    image_public_id:
      typeof src.image_public_id === 'string' && src.image_public_id.trim()
        ? src.image_public_id.trim()
        : null,
    alt_text:
      src.alt_text !== undefined ? cleanStr(src.alt_text).trim() : DEFAULT_NAV_EXPLORE.alt_text,
    fallbackImageUrl: fallbackImg,
    heading: cleanStr(src.heading, DEFAULT_NAV_EXPLORE.heading),
    address: cleanStr(src.address, DEFAULT_NAV_EXPLORE.address),
    buttonText: cleanStr(src.buttonText, DEFAULT_NAV_EXPLORE.buttonText) || 'Explore 280+ Menu',
    buttonLink: cleanStr(src.buttonLink, DEFAULT_NAV_EXPLORE.buttonLink) || '/menu/',
    phone: cleanStr(src.phone, DEFAULT_NAV_EXPLORE.phone),
  };
}
